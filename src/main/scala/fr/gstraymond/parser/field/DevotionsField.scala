package fr.gstraymond.parser.field

import fr.gstraymond.constant.Color.*

trait DevotionsField {

  def _devotions(`type`: Option[String], maybeCastingCost: Option[String]) = {
    val isPermanent = Seq("Instant", "Sorcery").forall { t =>
      `type`.exists {
        !_.contains(t)
      }
    }
    isPermanent -> maybeCastingCost match {
      case (true, Some(castingCost)) =>
        ONLY_COLORED_SYMBOLS
          .map { color =>
            castingCost
              .split(" ")
              // Each mana symbol (pure or hybrid, e.g. {2/R}) counts as one
              // toward devotion to each color it contains — never the generic
              // number. Hybrid symbols count once per color (CR: devotion).
              .collect {
                case symbol if symbol.contains(color.symbol) => 1
              }
              .sum
          }
          .distinct
          .filter(_ > 0)
      case _ => Seq.empty
    }
  }
}
