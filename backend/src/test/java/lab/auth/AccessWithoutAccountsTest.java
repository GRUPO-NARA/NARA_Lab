package lab.auth;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Falha fechada: desligar o serviço de contas não reabre as aulas ao público. */
@SpringBootTest(properties="nara.auth.enabled=false")
@AutoConfigureMockMvc
class AccessWithoutAccountsTest {
    @Autowired MockMvc api;
    @Test void catalogAndHealthRemainPublicButLearningAndAdminAreDenied() throws Exception {
        api.perform(get("/api/scenarios")).andExpect(status().isOk());
        api.perform(get("/health")).andExpect(status().isOk());
        api.perform(get("/api/school/relationships/state")).andExpect(status().isUnauthorized());
        api.perform(post("/api/simulations").contentType("application/json").content("{}"))
            .andExpect(status().isUnauthorized());
        api.perform(get("/internal/admin/access")).andExpect(status().isUnauthorized());
    }
}
