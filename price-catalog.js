// Published starting-price snapshot from the pinned GoVietStay website source. No live availability or final quote.
(function(){const catalog={
  "source": "https://github.com/govietstay-art/govietstay-main-website/blob/c5784263e27bd939965398b5f3938168ac9f4fda/app/ru/RussianHomeClient.tsx",
  "asOf": "2026-12-05",
  "currency": "VND",
  "combos": {
    "combo1": {
      "price": 2660000,
      "saving": 140000
    },
    "combo2": {
      "price": 2090000,
      "saving": 110000
    },
    "combo3": {
      "price": 3500000,
      "saving": 250000
    },
    "combo4": {
      "price": 3995000,
      "saving": 255000
    }
  },
  "tours": {
    "bana": {
      "adult": 1550000,
      "child": 1450000
    },
    "cham": {
      "adult": 950000,
      "child": null
    },
    "hoian": {
      "adult": 1250000,
      "child": 1000000
    },
    "hue": {
      "adult": 1450000,
      "child": 1250000
    }
  }
};for(const group of [catalog.combos,catalog.tours]){Object.values(group).forEach(Object.freeze);Object.freeze(group);}globalThis.GVS_PRICE_CATALOG=Object.freeze(catalog);})();
