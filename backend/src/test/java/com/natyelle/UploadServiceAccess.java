package com.natyelle;

import com.natyelle.service.UploadService;
import java.lang.reflect.Method;

/** Acesso ao metodo de pacote privado de UploadService para teste. */
final class UploadServiceAccess {
    static String ext(byte[] b) {
        try {
            Method m = UploadService.class.getDeclaredMethod("detectarExtensao", byte[].class, int.class);
            m.setAccessible(true);
            return (String) m.invoke(null, b, b.length);
        } catch (Exception e) { throw new RuntimeException(e); }
    }
}
