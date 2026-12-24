package dev.roster;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ResponseBody;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;

/** Give the dialog library a per-document nonce for its generated scroll lock stylesheet. */
@Controller
class IndexController {
    private final SecureRandom random = new SecureRandom();
    private final ClassPathResource page = new ClassPathResource("static/index.html");

    @GetMapping(value = {"/", "/index.html"}, produces = "text/html;charset=UTF-8")
    @ResponseBody
    String index(HttpServletResponse response) throws IOException {
        byte[] bytes = new byte[18];
        random.nextBytes(bytes);
        String nonce = Base64.getEncoder().encodeToString(bytes);
        response.setHeader("Cache-Control", "no-store");
        response.setHeader("Content-Security-Policy",
                LocalOnlyFilter.POLICY + "; style-src 'self' 'nonce-" + nonce + "'");
        return page.getContentAsString(StandardCharsets.UTF_8)
                .replace("__ROSTER_STYLE_NONCE__", nonce);
    }
}
