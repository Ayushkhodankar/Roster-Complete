package dev.roster;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.StringJoiner;

final class CandidateCsv {
    private CandidateCsv() {}

    static byte[] format(List<Candidate> candidates) {
        var csv = new StringBuilder("\uFEFFName,Email,Phone,Role,Location,Experience (years),Stage,Skills,Notes,Starred,Date added\r\n");
        for (var c : candidates) {
            var row = new StringJoiner(",");
            for (Object value : List.of(c.name(), c.email(), c.phone(), c.jobTitle(), c.location(),
                    c.experience(), c.stage(), c.skills(), c.notes(), c.starred(), c.createdAt())) {
                row.add(quote(value.toString()));
            }
            csv.append(row).append("\r\n");
        }
        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static String quote(String value) {
        // Quoting alone does not stop spreadsheet applications from evaluating formulas.
        String trimmed = value.stripLeading();
        String prefix = !trimmed.isEmpty() && "=+-@".indexOf(trimmed.charAt(0)) >= 0 ? "'" : "";
        return "\"" + prefix + value.replace("\"", "\"\"") + "\"";
    }
}
