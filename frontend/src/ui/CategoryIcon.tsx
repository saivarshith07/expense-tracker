import {
  Bus, Clapperboard, Coffee, Dumbbell, Footprints, Fuel, Gift, GraduationCap, HeartPulse, House, PawPrint, Plane,
  ReceiptText, Scissors, ShieldCheck, Shirt, ShoppingCart, Smartphone, Sparkles, SprayCan, Utensils, Wallet, Wrench, Zap,
  type LucideIcon,
} from 'lucide-react'

/** The first row whose word appears in the category's name wins, so order matters. */
const BY_WORD: [words: RegExp, icon: LucideIcon][] = [
  [/fuel|petrol|diesel|\bgas\b/, Fuel],
  [/servic|repair|mechanic|plumb|maintenan/, Wrench],
  [/grocer|vegetable|supermarket|kirana|provision/, ShoppingCart],
  [/coffee|\btea\b|chai|cafe/, Coffee],
  [/restaurant|food|dinner|lunch|breakfast|snack|swiggy|zomato|eat|dining|meal/, Utensils],
  [/rent|house|home|\bemi\b/, House],
  [/electric|power|current/, Zap],
  [/mobile|phone|recharge|wifi|internet|broadband/, Smartphone],
  [/bill|utilit|subscription/, ReceiptText],
  [/toiletr|soap|clean|laundry|detergent/, SprayCan],
  [/skin|beauty|cosmetic|makeup/, Sparkles],
  [/salon|hair|barber|groom/, Scissors],
  [/movie|entertain|stream|netflix|game|party|outing/, Clapperboard],
  [/shoe|footwear|sandal|sneaker/, Footprints],
  [/cloth|dress|shirt|fashion|apparel|wear/, Shirt],
  [/medic|doctor|pharma|hospital|health|dentist|clinic/, HeartPulse],
  [/gift|birthday|wedding/, Gift],
  [/insur/, ShieldCheck],
  [/gym|fitness|sport|yoga/, Dumbbell],
  [/book|course|educat|school|college|tuition|fees/, GraduationCap],
  [/\bpet\b|\bdog\b|\bcat\b|\bvet\b/, PawPrint],
  [/trip|travel|flight|hotel|holiday|vacation/, Plane],
  [/transport|\bcab\b|taxi|uber|\bola\b|\bauto\b|\bbus\b|train|metro|commute|parking|toll/, Bus],
]

/** Picked from the name, so a person's own categories get a fitting icon too. */
export function iconFor(name: string): LucideIcon {
  const lower = name.toLowerCase()
  return BY_WORD.find(([words]) => words.test(lower))?.[1] ?? Wallet
}

export function CategoryIcon({ name }: { name: string }) {
  const Shape = iconFor(name)
  return <Shape className="icon" aria-hidden="true" strokeWidth={1.8} />
}
