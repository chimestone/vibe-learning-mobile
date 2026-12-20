package app.vibelearning.mobile;

import android.os.Bundle;
import org.json.*;

public class ProbeMain extends Main {
    private String reply(Object content,String reason) throws Exception {
        JSONObject choice=new JSONObject().put("message",new JSONObject().put("content",content))
            .put("finish_reason",reason);
        return readReply(new JSONObject().put("choices",new JSONArray().put(choice)).toString(),"dummy-test-only");
    }
    private void reject(Object content,String reason) throws Exception {
        try{reply(content,reason);throw new AssertionError("invalid response accepted");}
        catch(JSONException expected){}
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        new Thread(()->{
            try{VaultTest.run();android.util.Log.i("VibeProbe","PASS Android encrypted archive suite");}
            catch(Exception e){throw new AssertionError(e);}
        }).start();
        try{
            JSONArray parts=new JSONArray().put(new JSONObject().put("type","text").put("text","甲"))
                .put(new JSONObject().put("type","text").put("text","乙"));
            if(!"甲乙".equals(reply(parts,"stop"))||!"甲".equals(reply("甲",null)))throw new AssertionError();
            reject("部分","length");
            reject("dummy-test-only","stop");
            reject(JSONObject.NULL,"stop");
            reject(new JSONArray().put(new JSONObject().put("type","image_url")),"stop");
            reject(parts.put(new JSONObject().put("type","image_url")),"stop");
            if(validConfig("https://other.example/v1","model","")||
               validConfig("http://test.example","m","dummy")||
               validConfig("https://test.example?a=b","m","dummy")||
               !validConfig("https://test.example/v1","m","dummy"))throw new AssertionError();
            android.util.Log.i("VibeProbe","PASS response parser and configuration checks");
        }catch(Exception e){throw new AssertionError(e);}
    }
}
