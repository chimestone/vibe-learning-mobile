package app.vibelearning.mobile;

import java.security.*;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

public final class VaultTest {
    static void reject(byte[] file,char[] pass) throws Exception {
        try{Vault.open(file,pass);throw new AssertionError("accepted invalid data");}
        catch(GeneralSecurityException expected){}
    }
    public static void run() throws Exception {
        char[] pass=("测试🔐"+java.util.UUID.randomUUID()).toCharArray();
        byte[] text="含中文、换行\n和公式 $a^2$".getBytes(StandardCharsets.UTF_8);
        byte[] one=Vault.seal(text,pass),two=Vault.seal(text,pass);
        if(!Vault.encrypted(one)||Arrays.equals(one,two)||!Arrays.equals(text,Vault.open(one,pass)))throw new AssertionError();
        reject(one,java.util.UUID.randomUUID().toString().toCharArray());
        for(int i:new int[]{0,3,5,20,32,one.length-1}){
            byte[] changed=one.clone();changed[i]^=1;reject(changed,pass);
        }
        for(int n:new int[]{0,3,32,48,one.length-1,one.length+1})reject(Arrays.copyOf(one,n),pass);
        Arrays.fill(pass,'\0');
    }
    public static void main(String[] args)throws Exception{
        run();
        byte[] large=new byte[Vault.MAX_PLAIN];
        new SecureRandom().nextBytes(large);
        char[] pass=java.util.UUID.randomUUID().toString().toCharArray();
        byte[] sealed=Vault.seal(large,pass);
        if(sealed.length!=Vault.MAX_FILE||!Arrays.equals(large,Vault.open(sealed,pass)))throw new AssertionError();
        reject(Arrays.copyOf(sealed,sealed.length+1),pass);
        try{Vault.seal(new byte[Vault.MAX_PLAIN+1],pass);throw new AssertionError();}
        catch(GeneralSecurityException expected){}
        System.out.println("PASS GCM, randomized salt/IV, Unicode, wrong password, tamper, truncation, 12 MiB boundary");
    }
}
