package com.natyelle.dto;

/** Imagem enviada pelo proprio sistema (/uploads/arquivo.ext) ou URL http(s). Vazio = sem imagem. Bloqueia javascript:, data: etc. */
public final class ImagemUrl {
    private ImagemUrl() {}
    public static final String REGEX = "^$|^/uploads/[A-Za-z0-9._-]+$|^https?://[^\\s<>\"']+$";
}
