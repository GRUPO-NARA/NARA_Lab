FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml ./
RUN mvn -B dependency:go-offline
COPY src ./src
RUN mvn -B package -DskipTests
FROM eclipse-temurin:21-jre
RUN groupadd --gid 10001 nara && useradd --uid 10001 --gid nara --no-create-home nara
WORKDIR /app
COPY --from=build /app/target/simulador-1.0.0.jar app.jar
USER nara
EXPOSE 8080
ENTRYPOINT ["java","-jar","/app/app.jar"]
