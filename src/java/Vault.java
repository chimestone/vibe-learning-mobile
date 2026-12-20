package app.vibelearning.mobile;

import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

final class Vault {
    // Format 1 fixes the algorithms and work factor. No untrusted cost parameters.
    private static final byte[] MAGIC={'V','L','B',1};
    private static final int SALT=16, IV=12, HEADER=MAGIC.length+SALT+IV, TAG=16;
    static final int MAX_PLAIN=12*1024*1024, MAX_FILE=MAX_PLAIN+HEADER+TAG;
    static boolean encrypted(byte[] data){
        return data.length>=3 && data[0]=='V' && data[1]=='L' && data[2]=='B';
    }
    private static Cipher cipher(int mode,byte[] header,char[] password) throws GeneralSecurityException {
        byte[] salt=Arrays.copyOfRange(header,MAGIC.length,MAGIC.length+SALT);
        PBEKeySpec spec=new PBEKeySpec(password,salt,600000,256);
        byte[] key=null;
        try{
            key=SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
            Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
            c.init(mode,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,header,HEADER-IV,IV));
            c.updateAAD(header);
            return c;
        }finally{
            spec.clearPassword();
            if(key!=null)Arrays.fill(key,(byte)0);
        }
    }
    static byte[] seal(byte[] clear,char[] password) throws GeneralSecurityException {
        if(clear.length==0||clear.length>MAX_PLAIN)throw new GeneralSecurityException("size");
        byte[] header=new byte[HEADER];
        new SecureRandom().nextBytes(header);
        System.arraycopy(MAGIC,0,header,0,MAGIC.length);
        byte[] file=Arrays.copyOf(header,HEADER+clear.length+TAG);
        int length=cipher(Cipher.ENCRYPT_MODE,header,password).doFinal(clear,0,clear.length,file,HEADER);
        if(length!=clear.length+TAG)throw new GeneralSecurityException("length");
        return file;
    }
    static byte[] open(byte[] file,char[] password) throws GeneralSecurityException {
        if(file.length<=HEADER+TAG||file.length>MAX_FILE||
           !Arrays.equals(MAGIC,Arrays.copyOf(file,MAGIC.length)))throw new GeneralSecurityException("header");
        return cipher(Cipher.DECRYPT_MODE,Arrays.copyOf(file,HEADER),password)
            .doFinal(file,HEADER,file.length-HEADER);
    }
}
