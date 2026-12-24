package dev.roster;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.Map;

@RestController
@RequestMapping("/api/candidates")
class CandidateController {
    private final CandidateService service;

    CandidateController(CandidateService service) { this.service = service; }

    @GetMapping
    CandidateRepository.Result search(@Valid @ModelAttribute CandidateQuery query) {
        return service.search(query);
    }

    @GetMapping("/counts")
    Map<String, Long> counts() { return service.counts(); }

    @GetMapping("/export")
    ResponseEntity<byte[]> export(@Valid @ModelAttribute CandidateQuery query) {
        return ResponseEntity.ok()
                .header("Content-Disposition", "attachment; filename=roster-candidates.csv")
                .header("Content-Type", "text/csv; charset=UTF-8")
                .body(service.export(query));
    }

    @GetMapping("/{id}")
    Candidate get(@PathVariable @Min(1) long id) { return service.get(id); }

    @PostMapping
    ResponseEntity<Candidate> create(@Valid @RequestBody CandidateInput input) {
        var candidate = service.create(input);
        return ResponseEntity.created(URI.create("/api/candidates/" + candidate.id())).body(candidate);
    }

    @PutMapping("/{id}")
    Candidate update(@PathVariable @Min(1) long id, @RequestParam @Min(0) long version,
                     @Valid @RequestBody CandidateInput input) {
        return service.update(id, version, input);
    }

    @DeleteMapping("/{id}")
    ResponseEntity<Void> delete(@PathVariable @Min(1) long id, @RequestParam @Min(0) long version) {
        service.delete(id, version);
        return ResponseEntity.noContent().build();
    }
}
