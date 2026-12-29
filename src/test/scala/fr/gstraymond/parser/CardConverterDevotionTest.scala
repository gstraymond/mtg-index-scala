package fr.gstraymond.parser

import fr.gstraymond.parser.field.DevotionsField
import org.junit.runner.RunWith
import org.specs2.mutable.Specification
import org.specs2.runner.JUnitRunner
import scala.annotation.nowarn

@nowarn
@RunWith(classOf[JUnitRunner])
class CardConverterDevotionTest extends Specification with DevotionsField {

  "card converter" should {
    "Nope" in {
      _devotions(Some("Instant"), None) === Seq.empty
    }

    "Eye of Nowhere" in {
      _devotions(Some("Sorcery -- Arcane"), Some("U U")) === Seq.empty
    }

    "Zuran Spellcaster" in {
      _devotion("2 U") === Seq(1)
    }

    "Zhou Yu, Chief Commander" in {
      _devotion("5 U U") === Seq(2)
    }

    "Yore-Tiller Nephilim" in {
      _devotion("W U B R") === Seq(1)
    }

    "Arsenal Thresher" in {
      _devotion("2 WB U") === Seq(1)
    }

    "Fireball" in {
      _devotion("X R") === Seq(1)
    }

    "Reaper King" in {
      _devotion("2/W 2/U 2/B 2/R 2/G") === Seq(1)
    }

    "Magmablood Archaic" in {
      _devotion("2/R 2/R 2/R") === Seq(3)
    }

    "Act of Aggression" in {
      _devotion("3 RP RP") === Seq(2)
    }

    "Decree of Justice" in {
      _devotion("X X 2 W W") === Seq(2)
    }

    "Emrakul, the Aeons Torn" in {
      _devotion("15") === Seq.empty
    }

    "Autochthon Wurm" in {
      _devotion("10 G G G W W") === Seq(2, 3).sorted
    }

    "Kozilek, the Great Distortion" in {
      _devotion("8 C C") === Seq.empty
    }

    // --- Hybrid / phyrexian regressions -------------------------------------
    // A mana symbol (pure or hybrid) counts ONCE toward devotion to each color
    // it contains, never its generic number. These guard the fix: the old code
    // took the leading digit of hybrid tokens (e.g. {2/R} -> 2), doubling values
    // and crashing on guild hybrids (W/U -> "W".toInt).

    "Mono-coloured hybrid counts one, not its generic number" in {
      _devotion("2/R") === Seq(1)
    }

    "Wildgrowth Archaic ({2/G}{2/G})" in {
      _devotion("2/G 2/G") === Seq(2)
    }

    "Convention Maro (1 G 2/U 2/R)" in {
      _devotion("1 G 2/U 2/R") === Seq(1)
    }

    "Guild hybrid counts one per colour (no crash on W/U)" in {
      _devotion("W/U") === Seq(1)
    }

    "Repeated guild hybrid" in {
      _devotion("W/U W/U") === Seq(2)
    }

    "Pure + hybrid of the same colour add up" in {
      _devotion("R 2/R") === Seq(2)
    }

    "Hybrid + pure of different colours collapse via distinct" in {
      _devotion("2/R W") === Seq(1)
    }

    "Phyrexian hybrid counts its colour" in {
      _devotion("W/P") === Seq(1)
    }

    "Phyrexian generic has no colour" in {
      _devotion("2/P") === Seq.empty
    }

    "Empty casting cost" in {
      _devotion("") === Seq.empty
    }

    "Instant with hybrid cost is excluded" in {
      _devotions(Some("Instant"), Some("2/R 2/R")) === Seq.empty
    }

    "Sorcery with hybrid cost is excluded" in {
      _devotions(Some("Sorcery"), Some("2/G 2/G")) === Seq.empty
    }

    "Planeswalker with hybrid cost counts" in {
      _devotions(Some("Legendary Planeswalker"), Some("2/U 2/R")) === Seq(1)
    }
  }

  private def _devotion(cc: String) =
    _devotions(Some("Creature"), Some(cc)).sorted
}
