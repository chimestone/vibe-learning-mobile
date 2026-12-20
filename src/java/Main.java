package app.vibelearning.mobile;

import android.app.*;
import android.os.*;
import android.content.*;
import android.content.res.Configuration;
import android.database.*;
import android.database.sqlite.*;
import android.view.*;
import android.widget.*;
import android.webkit.*;
import android.text.InputType;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

public class Main extends Activity {
    private WebView page;
    private SQLiteDatabase db;
    private String endpoint="", model="", key="";
    private byte[] pendingExport;
    private boolean vaultBusy;
    private volatile String imported;
    private static final int LIMIT=Vault.MAX_PLAIN;
    private volatile int serial;
    private volatile HttpsURLConnection active;
    private AlertDialog confirm;
    private static final String ORIGIN="https://appassets.androidplatform.net/";

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        db=openOrCreateDatabase("notes.db",MODE_PRIVATE,null);
        db.execSQL("CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY, body TEXT NOT NULL)");
        SharedPreferences prefs=getPreferences(0);
        endpoint=prefs.getString("endpoint","");
        model=prefs.getString("model","");
        page=new WebView(this);
        page.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        FrameLayout frame=new FrameLayout(this);
        frame.addView(page);
        setContentView(frame);
        updateBars();
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v,i)->{
                android.graphics.Insets pad=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.ime()|WindowInsets.Type.displayCutout());
                v.setPadding(pad.left,pad.top,pad.right,pad.bottom);
                return WindowInsets.CONSUMED;
            });
            frame.requestApplyInsets();
        }
        WebSettings settings=page.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setJavaScriptEnabled(true);
        settings.setTextZoom(Math.round(100*getResources().getConfiguration().fontScale));
        page.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                String url=r.getUrl().toString();
                if(url.startsWith(ORIGIN)){
                    String file=url.substring(ORIGIN.length());
                    if(file.matches("[a-zA-Z0-9_/.-]+")&&!file.contains("..")) try{
                        String type=file.endsWith(".js")?"application/javascript":file.endsWith(".css")?"text/css":
                            file.endsWith(".woff2")?"font/woff2":"text/html";
                        return new WebResourceResponse(type,type.startsWith("font")?null:"UTF-8",getAssets().open(file));
                    }catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",null);
            }
        });
        page.addJavascriptInterface(new Bridge(),"Phone");
        page.loadUrl(ORIGIN+"index.html");
    }
    private void updateBars(){
        boolean dark=new Bridge().dark();
        getWindow().getDecorView().setBackgroundColor(dark?0xff12221f:0xfffaf9f4);
        if(Build.VERSION.SDK_INT>=30){
            int bars=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            getWindow().getInsetsController().setSystemBarsAppearance(dark?0:bars,bars);
        }
    }
    @Override public void onConfigurationChanged(Configuration c){
        super.onConfigurationChanged(c);
        updateBars();
        page.getSettings().setTextZoom(Math.round(c.fontScale*100));
        page.evaluateJavascript("window.theme && theme()",null);
    }
    @Override public void onBackPressed(){
        page.evaluateJavascript("window.back && back()",v->{if(!"true".equals(v))finish();});
    }
    @Override public void onDestroy(){
        cancelRequest();
        key="";
        page.destroy();
        db.close();
        super.onDestroy();
    }
    private void message(String s){ Toast.makeText(this,s,Toast.LENGTH_LONG).show(); }
    private void cancelRequest(){
        serial++;
        HttpsURLConnection c=active;
        if(c!=null)new Thread(c::disconnect).start();
    }
    private void reply(int id,String answer,String error){
        runOnUiThread(()->{
            if(id==serial&&!isDestroyed())page.evaluateJavascript("receive("+JSONObject.quote(answer)+","+JSONObject.quote(error)+")",null);
        });
    }
    public final class Bridge {
        @JavascriptInterface public String look(){
            return getPreferences(0).getString("look","ridge");
        }
        @JavascriptInterface public void setLook(String value){
            if(value!=null && value.matches("ridge|orbit|pop|dusk|classic"))
                getPreferences(0).edit().putString("look",value).apply();
        }
        @JavascriptInterface public boolean dark(){
            return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
        }
        @JavascriptInterface public String load(){
            StringBuilder a=new StringBuilder("[");
            try(Cursor c=db.rawQuery("SELECT body FROM notes",null)){
                while(c.moveToNext()){if(a.length()>1)a.append(',');a.append(c.getString(0));}
            }
            return a.append(']').toString();
        }
        @JavascriptInterface public boolean save(String json){
            try{
                if(json.getBytes(StandardCharsets.UTF_8).length>900000)return false;
                String id=new JSONObject(json).getString("id");
                db.execSQL("INSERT OR REPLACE INTO notes(id,body) VALUES(?,?)",new Object[]{id,json});
                return true;
            }catch(Exception e){return false;}
        }
        @JavascriptInterface public void configure(){runOnUiThread(()->settingsDialog());}
        @JavascriptInterface public void cancel(){runOnUiThread(()->cancelRequest());}
        @JavascriptInterface public void ask(String prompt){runOnUiThread(()->{
            int id=++serial;
            if(key.isEmpty()){reply(id,"","请先打开模型设置，填写地址、模型和本次使用的令牌。");return;}
            if(prompt.length()>24000){reply(id,"","内容过长，请缩短问题或选区。");return;}
            confirm=new AlertDialog.Builder(Main.this).setTitle("发送一次，可能计费")
                .setMessage(endpoint+"\n"+model+" · 用量未知，取消后仍可能计费。\n\n将发送以下文字\n"+prompt)
                .setNegativeButton("取消",(d,w)->reply(id,"","已取消"))
                .setOnCancelListener(d->reply(id,"","已取消"))
                .setPositiveButton("确认发送",(d,w)->{
                    if(id!=serial)return;
                    String url=endpoint,m=model,k=key;
                    new Thread(()->request(id,url,m,k,prompt)).start();
                }).show();
        });}
        @JavascriptInterface public void pickBackup(){runOnUiThread(()->{
            imported=null;
            try{
                startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),9);
            }catch(ActivityNotFoundException e){message("没有可用的文件管理器");}
        });}
        @JavascriptInterface public String takeBackup(){
            String content=imported;
            imported=null;
            return content;
        }
        @JavascriptInterface public void writeBackup(String body){runOnUiThread(()->{
            if(pendingExport!=null||vaultBusy)return;
            passwordDialog(body.getBytes(StandardCharsets.UTF_8),true);
        });}
        @JavascriptInterface public boolean restore(String batch){
            // The renderer validated the snapshot. No existing primary key can be updated here.
            try{
                if(batch.getBytes(StandardCharsets.UTF_8).length>LIMIT)return false;
                JSONArray rows=new JSONArray(batch);
                db.beginTransaction();
                try{
                    for(int i=0;i<rows.length();i++){
                        JSONObject n=rows.getJSONObject(i);
                        String id=n.getString("id"),body=n.toString();
                        if(body.getBytes(StandardCharsets.UTF_8).length>900000)throw new IOException();
                        db.execSQL("INSERT INTO notes(id,body) VALUES(?,?)",new Object[]{id,body});
                    }
                    db.setTransactionSuccessful();
                }finally{db.endTransaction();}
                return true;
            }catch(Exception e){return false;}
        }
        @JavascriptInterface public void exportFile(String title,String body){runOnUiThread(()->{
            if(pendingExport!=null)return;
            pendingExport=body.getBytes(StandardCharsets.UTF_8);
            try{
                startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("text/html").putExtra(Intent.EXTRA_TITLE,title+".html"),7);
            }catch(ActivityNotFoundException e){pendingExport=null;message("没有可用的文件管理器");}
        });}
    }
    @Override protected void onActivityResult(int request,int result,Intent intent){
        super.onActivityResult(request,result,intent);
        if(request==9){
            if(result!=RESULT_OK||intent==null||intent.getData()==null){message("已取消选择");return;}
            new Thread(()->readBackup(intent.getData())).start();
            return;
        }
        if(request!=7&&request!=8)return;
        byte[] body=pendingExport;
        pendingExport=null;
        if(result!=RESULT_OK||intent==null||intent.getData()==null){message("已取消导出");return;}
        if(body==null){message("导出中断，请重新导出");return;}
        new Thread(()->{
            try(OutputStream out=getContentResolver().openOutputStream(intent.getData(),"wt")){
                out.write(body);
            }catch(Exception e){runOnUiThread(()->message("导出失败，请检查空间和位置"));return;}
            if(request==8){
                try(InputStream verify=getContentResolver().openInputStream(intent.getData())){
                    byte[] expected=body;
                    byte[] chunk=new byte[8192];
                    int offset=0,n;
                    while((n=verify.read(chunk))!=-1){
                        for(int i=0;i<n;i++)if(offset>=expected.length||chunk[i]!=expected[offset++])throw new IOException();
                    }
                    if(offset!=expected.length)throw new IOException();
                }catch(Exception e){runOnUiThread(()->message("未能核对写入结果，请另存一份并检查备份。"));return;}
            }
            runOnUiThread(()->message(request==8?"备份已保存并读回核对":"已导出独立副本"));
        }).start();
    }
    private void readBackup(android.net.Uri uri){
        String failure="";
        try(InputStream in=getContentResolver().openInputStream(uri)){
            ByteArrayOutputStream out=new ByteArrayOutputStream();
            byte[] buf=new byte[16384];
            int n;
            while((n=in.read(buf))!=-1){
                if(out.size()+n>Vault.MAX_FILE)throw new IOException();
                out.write(buf,0,n);
            }
            byte[] data=out.toByteArray();
            if(Vault.encrypted(data)){
                runOnUiThread(()->{if(!isDestroyed())passwordDialog(data,false);});
                return;
            }
            if(data.length>LIMIT)throw new IOException();
            imported=decodeBackup(data);
        }catch(Exception e){imported=null;failure="无法读取备份，请检查文件权限、编码和大小（内容最多 12 MiB）。";}
        showPreview(failure);
    }
    private String decodeBackup(byte[] data)throws IOException{
        return StandardCharsets.UTF_8.newDecoder().decode(java.nio.ByteBuffer.wrap(data)).toString();
    }
    private void showPreview(String failure){
        String error=JSONObject.quote(failure);
        runOnUiThread(()->{
            if(!isDestroyed())page.evaluateJavascript("previewArchive(Phone.takeBackup(),"+error+")",null);
        });
    }
    private void chooseDestination(byte[] bytes,boolean locked){
        if(pendingExport!=null)return;
        pendingExport=bytes;
        try{
            startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType(locked?"application/octet-stream":"application/json")
                .putExtra(Intent.EXTRA_TITLE,"Vibe-"+System.currentTimeMillis()+(locked?".vlb":".json")),8);
        }catch(ActivityNotFoundException e){pendingExport=null;message("没有可用的文件管理器");}
    }
    private char[] takeChars(EditText field){
        android.text.Editable text=field.getText();
        char[] chars=new char[text.length()];
        text.getChars(0,chars.length,chars,0);
        text.clear();
        return chars;
    }
    private void setActions(AlertDialog dialog,boolean enabled){
        for(int which:new int[]{DialogInterface.BUTTON_POSITIVE,DialogInterface.BUTTON_NEGATIVE,DialogInterface.BUTTON_NEUTRAL}){
            Button button=dialog.getButton(which);
            if(button!=null)button.setEnabled(enabled);
        }
    }
    private void passwordDialog(byte[] data,boolean saving){
        if(vaultBusy)return;
        ScrollView scroll=new ScrollView(this);
        LinearLayout box=new LinearLayout(this);box.setOrientation(1);box.setPadding(42,22,42,22);scroll.addView(box);
        TextView hint=new TextView(this);
        hint.setText(saving?"密码至少 10 个字符，建议使用独立长口令。密码不会保存，忘记后无法恢复。":"输入创建此文件时的密码。解密后仍需确认才会写入笔记。");
        box.addView(hint);
        EditText first=field(box,"备份密码","",true);
        EditText second=saving?field(box,"再次输入","",true):null;
        AlertDialog.Builder builder=new AlertDialog.Builder(this).setTitle(saving?"加密备份":"解锁备份").setView(scroll)
            .setNegativeButton("取消",null).setPositiveButton(saving?"加密保存":"解锁",null);
        if(saving)builder.setNeutralButton("明文选项",(dialog,w)->new AlertDialog.Builder(this)
            .setTitle("保存未加密的副本？").setMessage("任何拿到 JSON 文件的人都能阅读笔记、引文和草稿。")
            .setPositiveButton("确认明文保存",(d,x)->chooseDestination(data,false)).setNegativeButton("取消",null).show());
        AlertDialog d=builder.create();
        d.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        d.setOnDismissListener(dialog->{first.setText("");if(second!=null)second.setText("");});
        d.show();
        d.getButton(-1).setOnClickListener(v->{
            char[] pwd=takeChars(first),again=saving?takeChars(second):null;
            boolean ok=saving?Character.codePointCount(pwd,0,pwd.length)>=10&&java.util.Arrays.equals(pwd,again):pwd.length>0;
            if(again!=null)java.util.Arrays.fill(again,'\0');
            if(!ok){
                java.util.Arrays.fill(pwd,'\0');
                hint.setText(saving?"请两次输入相同的密码，至少 10 个字符。":"请输入密码。");
                first.requestFocus();return;
            }
            vaultBusy=true;
            d.setCancelable(false);
            setActions(d,false);
            hint.setText(saving?"正在加密…":"正在核对密码与文件…");
            new Thread(()->{
                try{
                    byte[] result=saving?Vault.seal(data,pwd):Vault.open(data,pwd);
                    String plain=saving?null:decodeBackup(result);
                    if(!saving)java.util.Arrays.fill(result,(byte)0);
                    runOnUiThread(()->{
                        if(isDestroyed())return;
                        vaultBusy=false;d.dismiss();
                        if(saving)chooseDestination(result,true);
                        else{imported=plain;showPreview("");}
                    });
                }catch(Exception ex){
                    runOnUiThread(()->{
                        if(isDestroyed())return;
                        vaultBusy=false;d.setCancelable(true);
                        setActions(d,true);
                        hint.setText(saving?"加密失败，未保存文件。":"密码不正确、文件已损坏或版本不支持。未更改笔记。");
                        first.requestFocus();
                    });
                }finally{java.util.Arrays.fill(pwd,'\0');}
            }).start();
        });
    }
    private EditText field(LinearLayout box,String name,String value,boolean secret){
        TextView label=new TextView(this);label.setText(name);box.addView(label);
        EditText edit=new EditText(this);
        edit.setSingleLine();
        if(secret){edit.setSaveEnabled(false);edit.setImeOptions(android.view.inputmethod.EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING);}
        edit.setInputType(InputType.TYPE_CLASS_TEXT|(secret?InputType.TYPE_TEXT_VARIATION_PASSWORD:InputType.TYPE_TEXT_VARIATION_URI));
        edit.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        edit.setText(value);box.addView(edit);return edit;
    }
    private void settingsDialog(){
        ScrollView scroll=new ScrollView(this);
        LinearLayout box=new LinearLayout(this);box.setOrientation(1);box.setPadding(48,24,48,24);scroll.addView(box);
        TextView hint=new TextView(this);
        hint.setText("仅用允许移动端访问的可信网关和短期令牌。不要填写 OpenAI 长期密钥。地址和模型保存在本机，令牌仅本次打开有效。修改配置需重填。");
        box.addView(hint);
        EditText url=field(box,"完整 HTTPS 地址（含 /v1/chat/completions）",endpoint,false);
        EditText name=field(box,"模型名",model,false);
        EditText token=field(box,key.isEmpty()?"访问令牌":"已配置 · 新令牌", "",true);
        AlertDialog d=new AlertDialog.Builder(this).setTitle("模型设置").setView(scroll)
            .setNegativeButton("返回",null).setNeutralButton("清除配置",(a,w)->{
                cancelRequest();key=endpoint=model="";getPreferences(0).edit().clear().apply();message("配置已清除");
            }).setPositiveButton("保存",null).create();
        d.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        d.show();
        d.getButton(-1).setOnClickListener(v->{
            String u=url.getText().toString().trim(),m=name.getText().toString().trim(),k=token.getText().toString().trim();
            if(!validConfig(u,m,k)){message("请检查完整 HTTPS 地址、模型名和令牌，地址不能含参数");return;}
            cancelRequest();
            endpoint=u;model=m;key=k;
            getPreferences(0).edit().putString("endpoint",u).putString("model",m).apply();
            d.dismiss();message("已保存，尚未测试连接");
        });
    }
    static String readReply(String raw,String token) throws JSONException {
        JSONObject choice=new JSONObject(raw).getJSONArray("choices").getJSONObject(0);
        String reason=choice.optString("finish_reason","");
        if(!reason.isEmpty()&&!"stop".equals(reason))throw new JSONException("incomplete");
        JSONObject message=choice.getJSONObject("message");
        if(!message.isNull("refusal")||!message.isNull("tool_calls"))throw new JSONException("non-text");
        Object content=message.get("content");
        StringBuilder result=new StringBuilder();
        if(content instanceof String)result.append((String)content);
        else if(content instanceof JSONArray){
            JSONArray parts=(JSONArray)content;
            for(int i=0;i<parts.length();i++){
                JSONObject part=parts.getJSONObject(i);
                if(!"text".equals(part.optString("type"))||!(part.get("text") instanceof String))
                    throw new JSONException("unsupported");
                result.append(part.getString("text"));
            }
        }
        String text=result.toString();
        if(text.trim().isEmpty()||text.contains(token))throw new JSONException("invalid");
        return text;
    }
    static boolean validConfig(String address,String name,String token){
        try{
            URI uri=new URI(address);
            return "https".equals(uri.getScheme())&&uri.getHost()!=null&&uri.getUserInfo()==null&&
                uri.getQuery()==null&&uri.getFragment()==null&&!name.isEmpty()&&token.matches("[!-~]+");
        }catch(URISyntaxException e){return false;}
    }
    private void request(int id,String url,String m,String k,String prompt){
        HttpsURLConnection c=null;
        try{
            byte[] data=new JSONObject().put("model",m).put("messages",new JSONArray().put(
                new JSONObject().put("role","user").put("content",prompt))).toString().getBytes(StandardCharsets.UTF_8);
            c=(HttpsURLConnection)new URL(url).openConnection();
            if(id!=serial)return;
            active=c;
            c.setInstanceFollowRedirects(false);c.setUseCaches(false);c.setConnectTimeout(15000);c.setReadTimeout(90000);
            c.setRequestMethod("POST");c.setDoOutput(true);c.setFixedLengthStreamingMode(data.length);
            c.setRequestProperty("Content-Type","application/json");
            c.setRequestProperty("Authorization","Bearer "+k);
            try(OutputStream out=c.getOutputStream()){out.write(data);}
            int status=c.getResponseCode();
            if(status!=200){reply(id,"","服务返回 "+status+"，请检查地址、权限和额度。");return;}
            ByteArrayOutputStream buffer=new ByteArrayOutputStream();
            try(InputStream in=c.getInputStream()){
                byte[] b=new byte[4096];int n;
                while((n=in.read(b))!=-1){
                    if(id!=serial)return;
                    if(buffer.size()+n>262144){reply(id,"","回答太长，请缩小问题范围。");return;}
                    buffer.write(b,0,n);
                }
            }
            reply(id,readReply(buffer.toString("UTF-8"),k),"");
        }catch(JSONException e){reply(id,"","未收到完整的文字回答。请检查输出限制或改用文字模型。");}
        catch(Exception e){reply(id,"","连接中断或超时，请检查网络和地址。不会自动重发。");}
        finally{if(c!=null)c.disconnect();if(active==c)active=null;}
    }
}
