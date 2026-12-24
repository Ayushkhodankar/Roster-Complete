package dev.roster;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
class CandidateService {
    private static final Logger log = LoggerFactory.getLogger(CandidateService.class);
    private final CandidateRepository repository;

    CandidateService(CandidateRepository repository) { this.repository = repository; }

    static class Missing extends RuntimeException {}
    static class Conflict extends RuntimeException {}
    static class ExportTooLarge extends RuntimeException {}

    @Transactional(readOnly = true)
    public byte[] export(CandidateQuery query) {
        int limit = 5000;
        var rows = repository.export(query, limit + 1);
        if (rows.size() > limit) throw new ExportTooLarge();
        return CandidateCsv.format(rows);
    }

    @Transactional(readOnly = true)
    public Candidate get(long id) {
        return repository.find(id).orElseThrow(Missing::new);
    }

    @Transactional(readOnly = true)
    public CandidateRepository.Result search(CandidateQuery query) {
        return repository.search(query);
    }

    @Transactional(readOnly = true)
    public java.util.Map<String, Long> counts() {
        return repository.counts();
    }

    public Candidate create(CandidateInput input) {
        long id = repository.insert(input);
        log.info("Created candidate id={}", id);
        return get(id);
    }

    public Candidate update(long id, long version, CandidateInput input) {
        if (!repository.update(id, version, input)) checkConflict(id);
        log.info("Updated candidate id={} version={}", id, version + 1);
        return get(id);
    }

    public void delete(long id, long version) {
        if (!repository.delete(id, version)) checkConflict(id);
        log.info("Deleted candidate id={}", id);
    }

    private void checkConflict(long id) {
        get(id); // Distinguish a missing record from a stale client.
        throw new Conflict();
    }
}
