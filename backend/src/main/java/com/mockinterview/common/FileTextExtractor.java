package com.mockinterview.common;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

@Component
public class FileTextExtractor {

    public String extractText(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Resume file is required");
        }
        String name = getLowerFileName(file);
        try {
            if (name.endsWith(".pdf")) {
                return extractPdf(file.getBytes());
            }
            if (name.endsWith(".docx")) {
                return extractDocx(file.getInputStream());
            }
            if (name.endsWith(".txt")) {
                return new String(file.getBytes(), StandardCharsets.UTF_8).trim();
            }
        } catch (IOException ex) {
            throw ApiException.badRequest("Could not read resume file");
        }
        throw ApiException.badRequest("Only PDF, DOCX, and TXT resumes are supported");
    }

    private String getLowerFileName(MultipartFile file) {
        String original = file.getOriginalFilename();
        return original == null ? "" : original.toLowerCase(Locale.ROOT);
    }

    private String extractPdf(byte[] bytes) throws IOException {
        try (PDDocument document = Loader.loadPDF(bytes)) {
            return new PDFTextStripper().getText(document).trim();
        }
    }

    private String extractDocx(InputStream inputStream) throws IOException {
        try (XWPFDocument document = new XWPFDocument(inputStream);
             XWPFWordExtractor extractor = new XWPFWordExtractor(document)) {
            return extractor.getText().trim();
        }
    }
}
