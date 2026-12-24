package dev.roster;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Set;

@Component
class LocalOnlyFilter extends OncePerRequestFilter {
    static final String POLICY =
            "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'";
    private static final Set<String> HOSTS = Set.of("localhost", "127.0.0.1");

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        response.setHeader("Content-Security-Policy", POLICY);
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("Referrer-Policy", "no-referrer");
        if (request.getRequestURI().startsWith("/api/")) response.setHeader("Cache-Control", "no-store");

        String origin = request.getHeader("Origin");
        String site = request.getHeader("Sec-Fetch-Site");
        if (!HOSTS.contains(request.getServerName())
                || (origin != null && !origin.equals(request.getScheme() + "://" + request.getHeader("Host")))
                || ("cross-site".equals(site) && request.getRequestURI().startsWith("/api/"))) {
            response.sendError(403);
            return;
        }
        chain.doFilter(request, response);
    }
}
