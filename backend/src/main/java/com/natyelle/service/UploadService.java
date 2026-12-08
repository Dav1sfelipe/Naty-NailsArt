package com.natyelle.service;

import com.natyelle.exception.BusinessException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * Guarda fotos em disco. O tipo e decidido pelo CONTEUDO do arquivo (assinatura binaria), nunca pelo nome ou pelo
 * Content-Type enviado. SVG e recusado de proposito (pode conter scripts). O nome gravado e sempre gerado pelo servidor.
 */
@Service
public class UploadService {
    private static final Logger log = LoggerFactory.getLogger(UploadService.class);
    private static final Pattern LOCAL = Pattern.compile("^/uploads/([A-Za-z0-9._-]+)$");
    private final Path pasta;

    public UploadService(@Value("${app.upload-dir}") String dir) throws IOException {
        this.pasta = Path.of(dir).toAbsolutePath().normalize();
        Files.createDirectories(pasta);
    }

    public Path pasta() { return pasta; }

    public String salvar(MultipartFile arquivo) {
        if (arquivo == null || arquivo.isEmpty()) throw new BusinessException("Selecione uma imagem.");
        byte[] cabecalho = new byte[12];
        int lidos;
        try (InputStream in = arquivo.getInputStream()) { lidos = in.readNBytes(cabecalho, 0, 12); }
        catch (IOException e) { throw new BusinessException("Não foi possível ler o arquivo enviado."); }
        String ext = detectarExtensao(cabecalho, lidos);
        if (ext == null) throw new BusinessException("Formato não suportado. Envie uma imagem JPG, PNG ou WebP.");
        String nome = UUID.randomUUID() + "." + ext;
        try (InputStream in = arquivo.getInputStream()) {
            Files.copy(in, pasta.resolve(nome), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            log.error("Falha ao gravar upload", e);
            throw new BusinessException(500, "Não foi possível salvar a imagem. Tente novamente.");
        }
        return "/uploads/" + nome;
    }

    /** Remove o arquivo se a URL apontar para um upload local. Ignora URLs externas e nomes suspeitos. */
    public void removerSeLocal(String url) {
        if (url == null) return;
        var m = LOCAL.matcher(url);
        if (!m.matches()) return;
        Path alvo = pasta.resolve(m.group(1)).normalize();
        if (!alvo.startsWith(pasta)) return;      // defesa contra path traversal
        try { Files.deleteIfExists(alvo); } catch (IOException e) { log.warn("Nao foi possivel remover {}", alvo); }
    }

    static String detectarExtensao(byte[] b, int n) {
        if (n >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return "jpg";
        if (n >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G'
                && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) return "png";
        if (n >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "webp";
        return null;
    }
}
