package com.natyelle.controller;

import com.natyelle.service.UploadService;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin/uploads")
public class AdminUploadController {
    private final UploadService uploads;
    public AdminUploadController(UploadService uploads) { this.uploads = uploads; }

    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> enviar(@RequestParam("arquivo") MultipartFile arquivo) {
        return Map.of("url", uploads.salvar(arquivo));
    }
}
