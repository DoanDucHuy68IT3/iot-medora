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
import java.util.*;

@RestController
@RequestMapping("/api/teacher/violations")
@CrossOrigin
public class TeacherViolationController {

    private final JdbcTemplate jdbc;

    @Value("${evidence.storage.path}")
    private String storagePath;

    public TeacherViolationController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // =========================================
    // LẤY VI PHẠM THEO USER ID
    // =========================================

    @GetMapping
    public List<Map<String, Object>> getViolations(
            @RequestParam Long userId
    ) {

        String sql = """
            SELECT
                cl.id,
                cl.camera_id AS cameraId,
                cd.camera_name AS cameraName,
                cl.person_id AS personId,
                p.person_code AS personCode,
                p.full_name AS personName,
                cl.violation_type_id AS violationTypeId,
                vt.code AS violationTypeCode,
                vt.name AS violationTypeName,
                cl.detected_at AS detectedAt,
                cl.confidence,
                cl.review_status AS reviewStatus,
                cl.source_event_id AS sourceEventId,
                cl.image_url AS storedImageUrl
            FROM camera_logs cl
            JOIN persons p
                ON cl.person_id = p.id
            JOIN violation_types vt
                ON cl.violation_type_id = vt.id
            LEFT JOIN camera_devices cd
                ON cl.camera_id = cd.id
            WHERE p.user_id = ?
            ORDER BY cl.detected_at DESC
            """;

        List<Map<String, Object>> rows =
                jdbc.queryForList(sql, userId);

        for (Map<String, Object> row : rows) {
            Long id = ((Number) row.get("id")).longValue();

            Object image = row.remove("storedImageUrl");

            row.put(
                    "imageUrl",
                    image == null || image.toString().isBlank()
                            ? null
                            : "/api/teacher/violations/" + id
                              + "/image?userId=" + userId
            );
        }

        return rows;
    }

    // =========================================
    // ĐỌC ẢNH THEO ID VI PHẠM
    // =========================================

    @GetMapping("/{logId}/image")
    public ResponseEntity<Resource> getImage(
            @PathVariable Long logId,
            @RequestParam Long userId
    ) {

        List<String> paths = jdbc.query(
                """
                SELECT cl.image_url
                FROM camera_logs cl
                JOIN persons p ON cl.person_id = p.id
                WHERE cl.id = ? AND p.user_id = ?
                """,
                (rs, row) -> rs.getString("image_url"),
                logId,
                userId
        );

        if (paths.isEmpty() || paths.get(0) == null) {
            return ResponseEntity.notFound().build();
        }

        return readImage(paths.get(0));
    }

    // =========================================
    // DANH SÁCH ẢNH THEO PERSON
    // =========================================

    @GetMapping("/{personId}/evidence")
    public ResponseEntity<List<String>> getEvidence(
            @PathVariable Long personId,
            @RequestParam Long userId,
            @RequestParam String type,
            @RequestParam String date
    ) {

        if (!ownsPerson(personId, userId)) {
            return ResponseEntity.notFound().build();
        }

        if (!validType(type) || !validDate(date)) {
            return ResponseEntity.badRequest().build();
        }

        try {
            Path root = Path.of(storagePath).toRealPath();

            Path folder = root
                    .resolve(type)
                    .resolve(personId.toString())
                    .resolve(date)
                    .normalize();

            if (!Files.isDirectory(folder)
                    || !folder.toRealPath().startsWith(root)) {
                return ResponseEntity.ok(List.of());
            }

            try (var files = Files.walk(folder, 5)) {
                List<String> result = files
                        .filter(Files::isRegularFile)
                        .filter(this::isImage)
                        .filter(path -> {
                            try {
                                return path.toRealPath().startsWith(root);
                            } catch (Exception e) {
                                return false;
                            }
                        })
                        .map(path -> folder.relativize(path)
                                .toString()
                                .replace("\\", "/"))
                        .sorted()
                        .toList();

                return ResponseEntity.ok(result);
            }

        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    // =========================================
    // LẤY ẢNH TRỰC TIẾP THEO HELMET/SCARF/...
    // =========================================

    @GetMapping("/{personId}/evidence/image")
    public ResponseEntity<Resource> getEvidenceImage(
            @PathVariable Long personId,
            @RequestParam Long userId,
            @RequestParam String type,
            @RequestParam String date,
            @RequestParam String filename
    ) {

        if (!ownsPerson(personId, userId)) {
            return ResponseEntity.notFound().build();
        }

        if (!validType(type) || !validDate(date)) {
            return ResponseEntity.badRequest().build();
        }

        try {
            Path root = Path.of(storagePath).toRealPath();

            Path file = root.resolve(type)
                    .resolve(personId.toString())
                    .resolve(date)
                    .resolve(filename)
                    .normalize();

            return serveFile(root, file);

        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    // =========================================
    // API RIÊNG CHO ANGULAR
    // =========================================

    @GetMapping("/evidence-image")
    public ResponseEntity<Resource> evidenceImage(
            @RequestParam Long userId,
            @RequestParam Long personId,
            @RequestParam String type,
            @RequestParam String date,
            @RequestParam String filename
    ) {
        return getEvidenceImage(
                personId, userId, type, date, filename
        );
    }

    // =========================================
    // HÀM HỖ TRỢ
    // =========================================

    private boolean ownsPerson(Long personId, Long userId) {
        Integer count = jdbc.queryForObject(
                """
                SELECT COUNT(*)
                FROM persons
                WHERE id = ? AND user_id = ?
                """,
                Integer.class,
                personId,
                userId
        );

        return count != null && count > 0;
    }

    private boolean validType(String type) {
        return Set.of(
                "helmet", "scarf", "smoking", "tuck", "footwear"
        ).contains(type);
    }

    private boolean validDate(String date) {
        try {
            LocalDate.parse(date);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private boolean isImage(Path path) {
        String name = path.getFileName()
                .toString()
                .toLowerCase(Locale.ROOT);

        return name.endsWith(".jpg")
                || name.endsWith(".jpeg")
                || name.endsWith(".png")
                || name.endsWith(".webp");
    }

    private ResponseEntity<Resource> readImage(String stored) {

        try {
            Path root = Path.of(storagePath).toRealPath();

            String path = stored.trim().replace("\\", "/");

            // MySQL: /storage_images/helmet/1705/.../1.jpg
            if (path.startsWith("/storage_images/")) {
                path = path.substring("/storage_images/".length());
            } else if (path.startsWith("storage_images/")) {
                path = path.substring("storage_images/".length());
            } else if (path.startsWith(root.toString() + "/")) {
                path = path.substring(root.toString().length() + 1);
            } else if (path.startsWith("/")) {
                return ResponseEntity.notFound().build();
            }

            return serveFile(root, root.resolve(path).normalize());

        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    private ResponseEntity<Resource> serveFile(Path root, Path file) {

        try {
            if (!file.startsWith(root) || !Files.isRegularFile(file)) {
                System.err.println("[Evidence] Không tìm thấy: " + file);
                return ResponseEntity.notFound().build();
            }

            Path realFile = file.toRealPath();

            if (!realFile.startsWith(root) || !isImage(realFile)) {
                return ResponseEntity.notFound().build();
            }

            String contentType = Files.probeContentType(realFile);

            if (contentType == null || !contentType.startsWith("image/")) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .body(new FileSystemResource(realFile));

        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
}