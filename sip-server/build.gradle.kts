plugins {
    java
    application
}

group = "com.sipserver"
version = "0.1.0"

java {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
}

repositories {
    mavenCentral()
}

// PJSUA2 is not on Maven; you must build from pjproject and copy JAR + native libs to sip-server/native/
// See sip-server/README.md and project root README.
val pjsua2Dir = file(project.findProperty("pjsua2Dir")?.toString() ?: "native")
val pjsua2JavaDir = file("$pjsua2Dir/java")
val pjsua2Jar = file("$pjsua2JavaDir/pjsua2.jar")

dependencies {
    if (pjsua2Jar.exists()) {
        implementation(files(pjsua2Jar))
    }
}

application {
    mainClass.set("com.sipserver.SipServerMain")
}

val nativeLibPath = pjsua2JavaDir.absolutePath
tasks.named<JavaExec>("run") {
    jvmArgs("-Djava.library.path=$nativeLibPath")
}
tasks.named<Test>("test") {
    jvmArgs("-Djava.library.path=$nativeLibPath")
}

tasks.named<JavaCompile>("compileJava") {
    options.release.set(17)
}
