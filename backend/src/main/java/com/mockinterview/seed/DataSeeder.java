package com.mockinterview.seed;

import com.mockinterview.entity.User;
import com.mockinterview.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final String DEMO_EMAIL = "demo@mockinterview.local";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.existsByEmail(DEMO_EMAIL)) {
            return;
        }
        User demo = new User();
        demo.setName("Demo Developer");
        demo.setEmail(DEMO_EMAIL);
        demo.setPasswordHash(passwordEncoder.encode("password123"));
        userRepository.save(demo);
    }
}
