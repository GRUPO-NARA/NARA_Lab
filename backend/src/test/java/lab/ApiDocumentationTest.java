package lab;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@org.springframework.security.test.context.support.WithMockUser(roles="LEARNER")
@AutoConfigureMockMvc
class ApiDocumentationTest {
    @Autowired
    MockMvc api;

    @Test
    void publishesTheSwaggerUiAndSimulationContract() throws Exception {
        api.perform(get("/swagger-ui/index.html"))
            .andExpect(status().isOk())
            .andExpect(content().string(containsString("Swagger UI")));

        String post = "$.paths['/api/simulations'].post";
        String module = "Módulo backend\\Springboot";
        api.perform(get("/v3/api-docs"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.info.title").value("NARA Lab"))
            .andExpect(jsonPath("$.tags[*].name").value(containsInAnyOrder(module, "Módulo — Inteligência Artificial", "Módulo — Lógica de Programação")))
            .andExpect(jsonPath("$.tags[?(@.name == 'Módulo — Inteligência Artificial')].description").isNotEmpty())
            .andExpect(jsonPath("$.paths['/api/scenarios'].get.tags[0]").value(module))
            .andExpect(jsonPath(post + ".tags[0]").value(module))
            .andExpect(jsonPath("$.paths['/api/scenarios'].get.responses['200']").exists())
            .andExpect(jsonPath("$.paths['/api/ia/scenarios'].get.tags[0]").value("Módulo — Inteligência Artificial"))
            .andExpect(jsonPath("$.paths['/api/ia/simulations'].post.tags[0]").value("Módulo — Inteligência Artificial"))
            .andExpect(jsonPath("$.paths['/api/logic/print-input/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/logic/variables/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/logic/operators/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/logic/conditionals/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/logic/loops/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/logic/structures/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/logic/functions/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/logic/functions-average/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/git/remote/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/git/branches/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/git/pull/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/fastapi/first/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/fastapi/first-route/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/fastapi/params-path/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/fastapi/params-query/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/fastapi/params/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/fastapi/body-send/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/fastapi/body-check/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/fastapi/body/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/git/pull-open/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/git/branches-merge/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/git/remote-push/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/git/history/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/git/history-ignore/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/git/commit/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/git/commit-first/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/logic/objects/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/logic/objects-robot/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/logic/structures-list/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/logic/loops-range/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/school/simulations'].post.tags[0]").value(module))
            .andExpect(jsonPath("$.paths['/api/school/scenarios'].get.tags[0]").value(module))
            .andExpect(jsonPath("$.paths['/api/school/dto/simulations'].post.tags[0]").value(module))
            .andExpect(jsonPath("$.paths['/api/school/dto/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/school/validation/simulations'].post.tags[0]").value(module))
            .andExpect(jsonPath("$.paths['/api/school/validation/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/school/jpa/simulations'].post.tags[0]").value(module))
            .andExpect(jsonPath("$.paths['/api/school/relationships/simulations'].post.tags[0]").value(module))
            .andExpect(jsonPath("$.paths['/api/school/relationships/state'].get.tags[0]").value(module))
            .andExpect(jsonPath("$.paths['/api/school/transactions/state'].get.tags[0]").value(module))
            .andExpect(jsonPath("$.paths['/api/boot/scenarios'].get.tags[0]").value(module))
            .andExpect(jsonPath("$.paths['/api/security/scenarios'].get.tags[0]").value(module))
            .andExpect(jsonPath("$.paths['/api/security/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/http-bridge/scenarios'].get.tags[0]").value(module))
            .andExpect(jsonPath("$.paths['/api/http-bridge/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/boot/simulations'].post.tags[0]").value(module))
            .andExpect(jsonPath("$.paths['/api/boot/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/school/transactions/simulations'].post.tags[0]").value(module))
            .andExpect(jsonPath("$.paths['/api/school/transactions/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/school/jpa/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath("$.paths['/api/school/simulations'].post.responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath(post + ".responses.keys()").value(containsInAnyOrder("200", "400")))
            .andExpect(jsonPath(post + ".requestBody.required").value(true))
            .andExpect(jsonPath(post + ".requestBody.content['application/json'].examples.keys()")
                .value(containsInAnyOrder("Cadastro válido", "Preço inválido", "Banco indisponível")))
            .andExpect(jsonPath("$.components.schemas.Response.properties.status.type").value("integer"))
            .andExpect(jsonPath("$.components.schemas.Response.properties.body.oneOf.length()").value(2))
            .andExpect(jsonPath("$.components.schemas.Step.properties.code.oneOf[0]['$ref']")
                .value("#/components/schemas/Code"))
            .andExpect(jsonPath("$.components.schemas.Step.properties.code.oneOf[1].type").value("null"));
    }
}
