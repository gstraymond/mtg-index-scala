import sbt.*

object Dependencies {
  lazy val sttp   = "com.softwaremill.sttp.client4" %% "core"   % "4.2.0"
  lazy val jsoup  = "org.jsoup"                      % "jsoup"  % "1.24.1"
  lazy val scribe = "com.outr"                      %% "scribe" % "3.19.1"

  lazy val jsoniter_core   = "com.github.plokhotnyuk.jsoniter-scala" %% "jsoniter-scala-core"   % "2.45.0"
  lazy val jsoniter_macros = "com.github.plokhotnyuk.jsoniter-scala" %% "jsoniter-scala-macros" % "2.45.0"

  lazy val specs2_core  = "org.specs2" %% "specs2-core"  % "5.11.0"
  lazy val specs2_junit = "org.specs2" %% "specs2-junit" % "5.11.0"
}
