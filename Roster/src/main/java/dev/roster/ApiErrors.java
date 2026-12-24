package dev.roster;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.*;

@RestControllerAdvice(assignableTypes = {CandidateController.class, AccountController.class})
class ApiErrors {
    private static final Logger log = LoggerFactory.getLogger(ApiErrors.class);
    record ErrorBody(String message, Map<String, String> fields) {}

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ErrorBody> invalid(MethodArgumentNotValidException ex) {
        Map<String, String> fields = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(e -> fields.putIfAbsent(e.getField(),
                e.isBindingFailure() ? "Invalid value" : Objects.toString(e.getDefaultMessage(), "Invalid value")));
        return ResponseEntity.badRequest().body(new ErrorBody("Check the highlighted fields.", fields));
    }

    @ExceptionHandler(DuplicateKeyException.class)
    ResponseEntity<ErrorBody> duplicate() {
        return ResponseEntity.status(409).body(new ErrorBody("Email already in use.",
                Map.of("email", "A candidate with this email already exists.")));
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ErrorBody> other(Exception ex) {
        return switch (ex) {
            case AccountController.Problem e -> error(e.status, e.getMessage());
            case CandidateService.Missing e -> error(404, "Candidate not found.");
            case CandidateService.ExportTooLarge e -> error(422, "Filter to 5,000 candidates or fewer to export.");
            case CandidateService.Conflict e -> error(409, "This record has changed. Reopen it and try again.");
            case HttpMessageNotReadableException e -> error(400, "Check the JSON fields, data types and stage.");
            case MethodArgumentTypeMismatchException e -> error(400, "Invalid parameter value.");
            case ErrorResponse e -> error(e.getStatusCode().value(), "Check request parameters and content type.");
            default -> {
                log.error("Unexpected request failure ({})", ex.getClass().getSimpleName());
                yield error(500, "The operation failed. Please try again.");
            }
        };
    }

    private ResponseEntity<ErrorBody> error(int status, String message) {
        return ResponseEntity.status(status).body(new ErrorBody(message, Map.of()));
    }
}
