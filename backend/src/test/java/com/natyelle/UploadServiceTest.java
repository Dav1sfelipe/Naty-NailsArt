package com.natyelle;

import static org.assertj.core.api.Assertions.assertThat;

import com.natyelle.service.UploadService;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class UploadServiceTest {
    @TempDir Path tmp;

    @Test void removerSeLocalNaoSaiDaPastaNemApagaUrlExterna() throws Exception {
        Path pasta = tmp.resolve("up");
        UploadService s = new UploadService(pasta.toString());
        Path fora = tmp.resolve("importante.txt");
        Files.writeString(fora, "x");
        s.removerSeLocal("/uploads/../importante.txt");
        s.removerSeLocal("/uploads/..%2Fimportante.txt");
        s.removerSeLocal("https://exemplo.com/uploads/importante.txt");
        s.removerSeLocal(null);
        assertThat(Files.exists(fora)).isTrue();
    }

    @Test void detectaTiposPelaAssinatura() {
        assertThat(UploadServiceAccess.ext(new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0})).isEqualTo("jpg");
        assertThat(UploadServiceAccess.ext("GIF89a......".getBytes())).isNull();
        assertThat(UploadServiceAccess.ext(new byte[]{1, 2})).isNull();
    }
}
