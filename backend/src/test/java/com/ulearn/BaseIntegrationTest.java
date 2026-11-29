package com.ulearn;

import com.ulearn.catalog.youtube.YouTubeClient;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Base class for integration tests. It boots the full application against a Testcontainers
 * PostgreSQL database, configures MockMvc, and replaces the YouTube client with a mock, so every
 * integration test shares one cached application context instead of each declaring its own
 * annotations. The mock lives here rather than on each subclass so the whole suite keeps a single
 * context key. Subclasses add {@code @Transactional} when they need rollback; tests that need a
 * genuinely different configuration (for example explicit properties or extra {@code @Import}s) may
 * still extend this and add those annotations, accepting a separate cached context.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
public abstract class BaseIntegrationTest {

  @Autowired protected MockMvc mockMvc;

  @MockitoBean protected YouTubeClient youTubeClient;
}
