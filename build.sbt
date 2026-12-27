import org.typelevel.sbt.tpolecat.ReleaseMode

import Dependencies.*

ThisBuild / scalaVersion                 := "3.10.1" // Scala 3.8+ requires JDK 17+ (server JDK 21)
ThisBuild / version                      := "26"
ThisBuild / organization                 := "fr.gstraymond"
ThisBuild / organizationName             := "gstraymond"
ThisBuild / packageDoc / publishArtifact := false
ThisBuild / packageSrc / publishArtifact := false

ThisBuild / tpolecatDefaultOptionsMode := ReleaseMode

lazy val root = (project in file("."))
  .enablePlugins(JavaAppPackaging, GraalVMNativeImagePlugin)
  .settings(
    name := "mtg-index-scala",
    libraryDependencies ++= List(
      jsoup,
      jsoniter_core,
      scribe,
      sttp
    ),
    libraryDependencies ++= List(specs2_core, specs2_junit).map(_ % Test),
    Compile / run / mainClass        := Some("fr.gstraymond.task.MtgIndexScala"),
    Compile / packageBin / mainClass := Some("fr.gstraymond.task.MtgIndexScala"),
    GraalVMNativeImage / mainClass   := Some("fr.gstraymond.task.MtgIndexScala"),
    graalVMNativeImageCommand := "/Library/Java/JavaVirtualMachines/graalvm-23.jdk/Contents/Home/bin/native-image",
    scalacOptions ++= Seq(
      // https://docs.scala-lang.org/scala3/reference/other-new-features/indentation.html
      "-no-indent",
      // "-rewrite",
      // https://docs.scala-lang.org/scala3/reference/other-new-features/safe-initialization.html
      "-Wsafe-init",
      // https://docs.scala-lang.org/scala3/guides/migration/tooling-migration-mode.html
      "-source:future-migration"
    )
  )
  .dependsOn(macros)

// TODO can be merged in root
lazy val macros = project.settings(
  libraryDependencies += jsoniter_macros % "compile-internal"
)
