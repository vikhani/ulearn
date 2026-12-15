package com.ulearn.preferences.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import com.ulearn.BaseIntegrationTest;
import com.ulearn.preferences.persistence.UserPreferencesRepository;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Runs two first-time preference saves concurrently against real committed transactions, so the
 * atomic upsert is exercised under a genuine insert race. Because it commits (no test transaction),
 * it hard-deletes the rows it created in a finally block to leave the shared database clean.
 */
class PreferencesConcurrencyCommitTest extends BaseIntegrationTest {

  @Autowired UserPreferencesRepository userPreferencesRepository;

  @Autowired TransactionTemplate transactionTemplate;

  @Test
  void concurrentFirstSavesProduceOneRowAndBothSucceed() throws Exception {
    ExecutorService pool = Executors.newFixedThreadPool(2);
    try {
      CountDownLatch start = new CountDownLatch(1);
      List<Future<Integer>> results =
          List.of(
              pool.submit(save("DARK", "SHARED", start)),
              pool.submit(save("SYSTEM", "PRIVATE", start)));

      start.countDown();

      for (Future<Integer> result : results) {
        assertThat(result.get(10, TimeUnit.SECONDS)).isEqualTo(200);
      }
      assertThat(userPreferencesRepository.count()).isEqualTo(1);
    } finally {
      pool.shutdownNow();
      pool.awaitTermination(10, TimeUnit.SECONDS);
      transactionTemplate.executeWithoutResult(status -> userPreferencesRepository.deleteAll());
    }
  }

  private Callable<Integer> save(String theme, String visibility, CountDownLatch start) {
    return () -> {
      start.await();
      return mockMvc
          .perform(
              put("/api/preferences")
                  .with(httpBasic("test-user", "test-password"))
                  .contentType(MediaType.APPLICATION_JSON)
                  .content(
                      "{\"theme\":\""
                          + theme
                          + "\",\"defaultCourseVisibility\":\""
                          + visibility
                          + "\"}"))
          .andReturn()
          .getResponse()
          .getStatus();
    };
  }
}
