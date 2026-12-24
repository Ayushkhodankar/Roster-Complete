package dev.roster;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.io.IOException;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.util.Set;

@Configuration
class SessionGuard implements HandlerInterceptor, WebMvcConfigurer {
    @Retention(RetentionPolicy.RUNTIME)
    @interface Public {}

    private final AccountStore accounts;

    SessionGuard(AccountStore accounts) { this.accounts = accounts; }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(this);
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws IOException {
        // Check the resolved controller, independent of URL spelling. Static assets remain public.
        if (!(handler instanceof HandlerMethod endpoint)
                || !endpoint.getBeanType().isAnnotationPresent(RestController.class)) return true;

        response.setHeader("Cache-Control", "no-store");
        if (!Set.of("GET", "HEAD").contains(request.getMethod())
                && !"1".equals(request.getHeader("X-Roster-Request"))) {
            return reject(response, 403, "Missing Roster request header.");
        }
        if (endpoint.hasMethodAnnotation(Public.class)) return true;
        if (accounts.authenticated(request, accounts.credentials())) return true;
        return reject(response, 401, "Sign in to access this workspace.");
    }

    private boolean reject(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.getWriter().write("{\"message\":\"" + message + "\",\"fields\":{}}");
        return false;
    }
}
