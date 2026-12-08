package com.natyelle.util;

public final class Textos {
    private Textos() {}
    /** Remove espacos nas pontas; texto vazio vira null (campo "nao informado"). */
    public static String limpar(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}
