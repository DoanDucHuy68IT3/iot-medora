package com.medisense.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.Locale;
import java.util.Set;

@RestController
@RequestMapping("/api/teacher/evidence")
@CrossOrigin
public class TeacherEvidenceController {

    private final JdbcTemplate jdbc;

    @Value("${evidence.storage.path}")
    private String storagePath;

    public TeacherEvidenceController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/image")
    public ResponseEntity<Resource> getImage(
            @RequestParam Long userId,
            @RequestParam Long personId,
            @RequestParam String type,
            @RequestParam String date,
            @RequestParam String filename
    ) {

        // 1. Kiểm tra học sinh thuộc giáo viên
        Integer count = jdbc.queryForObject(
                """
                SELECT COUNT(*)
                FROM persons
                WHERE id = ?
                  AND user_id = ?
                """,
                Integer.class,
                personId,
                userId
        );

        if (count == null || count == 0) {
            return ResponseEntity.notFound().build();
        }

        // 2. Chỉ chấp nhận loại vi phạm hợp lệ
        Set<String> allowedTypes = Set.of(
                "helmet",
                "scarf",
                "smoking",
                "tuck",
                "footwear"
        );

        if (!allowedTypes.contains(type)) {
            return ResponseEntity.badRequest().build();
        }

        // 3. Kiểm tra ngày
        try {
            LocalDate.parse(date);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }

        // 4. Kiểm tra tên ảnh
        if (!filename.matches("[A-Za-z0-9_.-]+")
                || filename.startsWith(".")) {
            return ResponseEntity.badRequest().build();
        }

        String lower = filename.toLowerCase(Locale.ROOT);

        if (!lower.endsWith(".jpg")
                && !lower.endsWith(".jpeg")
                && !lower.endsWith(".png")
                && !lower.endsWith(".webp")) {
            return ResponseEntity.badRequest().build();
        }

        try {
            // 5. Thư mục gốc
            Path root = Path.of(storagePath).toRealPath();

            // 6. Đường dẫn ảnh
            Path file = root
                    .resolve(type)
                    .resolve(personId.toString())
                    .resolve(date)
                    .resolve(filename)
                    .normalize();

            if (!Files.isRegularFile(file)) {
                System.err.println(
                        "[Evidence] Không tìm thấy file: " + file
                );

                return ResponseEntity.notFound().build();
            }

            // 7. Ngăn truy cập ngoài thư mục gốc
            Path realFile = file.toRealPath();

            if (!realFile.startsWith(root)) {
                return ResponseEntity.notFound().build();
            }

            // 8. Kiểm tra MIME
            String contentType = Files.probeContentType(realFile);

            if (contentType == null ||
                    !contentType.startsWith("image/")) {

                return ResponseEntity.notFound().build();
            }

            // 9. Trả ảnh
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .body(new FileSystemResource(realFile));

        } catch (Exception e) {
            e.printStackTrace();

            return ResponseEntity
                    .internalServerError()
                    .build();
        }
    }
}