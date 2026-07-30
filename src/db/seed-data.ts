import { sql } from "drizzle-orm";
import { db } from "@/db";
import { characters, diceRolls, items, quests, sessions, spells, users } from "@/db/schema";
import { hashPassword } from "@/lib/auth";

function minutesAgo(m: number): Date {
  return new Date(Date.now() - m * 60_000);
}

export async function runSeed(): Promise<void> {
  console.log("[seed] Pulizia dati esistenti…");
  await db.delete(diceRolls);
  await db.delete(items);
  await db.delete(spells);
  await db.delete(quests);
  await db.delete(characters);
  await db.delete(sessions);
  await db.delete(users);
  await db.execute(sql`ALTER SEQUENCE users_id_seq RESTART WITH 1`);
  await db.execute(sql`ALTER SEQUENCE characters_id_seq RESTART WITH 1`);
  await db.execute(sql`ALTER SEQUENCE spells_id_seq RESTART WITH 1`);
  await db.execute(sql`ALTER SEQUENCE items_id_seq RESTART WITH 1`);
  await db.execute(sql`ALTER SEQUENCE quests_id_seq RESTART WITH 1`);
  await db.execute(sql`ALTER SEQUENCE dice_rolls_id_seq RESTART WITH 1`);
  await db.execute(sql`ALTER SEQUENCE sessions_id_seq RESTART WITH 1`);

  console.log("[seed] Creazione utenti…");
  const [demo] = await db
    .insert(users)
    .values({
      name: "Rowan Ashvale",
      email: "demo@dnd.com",
      passwordHash: await hashPassword("dragonfire"),
    })
    .returning();
  await db.insert(users).values({
    name: "Mira la Dungeon Master",
    email: "dm@dnd.com",
    passwordHash: await hashPassword("beholder"),
  });
  const uid = demo!.id;

  await insertDemoContent(uid);
  console.log("[seed] Completato.");
}

/**
 * Inserisce la campagna demo (eroi, formule, bottino, imprese, dadi) per un
 * utente già esistente. NON cancella nulla: è sicuro da richiamare per
 * ripristinare i dati demo senza toccare gli account reali.
 */
export async function insertDemoContent(uid: number): Promise<void> {
  console.log("[seed] Creazione personaggi…");
  const chars = await db
    .insert(characters)
    .values([
      {
        userId: uid,
        name: "Seraphine Dawnwhisper",
        race: "Mezzelfo",
        charClass: "Bardo",
        background: "Intrattenitore",
        alignment: "Caotico Buono",
        level: 5,
        xp: 7200,
        hp: 33,
        maxHp: 38,
        ac: 15,
        str: 8,
        dex: 16,
        con: 14,
        int: 12,
        wis: 11,
        cha: 18,
        accent: "#d09a33",
        isFavorite: true,
        notes: "Porta un liuto accordato con corde d'argento. Deve all'oste 12 mo e una ballata.",
        createdAt: minutesAgo(60 * 24 * 21),
      },
      {
        userId: uid,
        name: "Torgrim Ironvale",
        race: "Nano",
        charClass: "Guerriero",
        background: "Soldato",
        alignment: "Legale Buono",
        level: 6,
        xp: 19800,
        hp: 52,
        maxHp: 58,
        ac: 19,
        str: 17,
        dex: 10,
        con: 16,
        int: 9,
        wis: 12,
        cha: 8,
        accent: "#d97b45",
        notes: "Odia i goblin con la passione di mille focolari. Russa in Nanico.",
        createdAt: minutesAgo(60 * 24 * 20),
      },
      {
        userId: uid,
        name: "Nyx Shadowmere",
        race: "Tiefling",
        charClass: "Warlock",
        background: "Monello",
        alignment: "Caotico Neutrale",
        level: 4,
        xp: 5400,
        hp: 19,
        maxHp: 27,
        ac: 14,
        str: 8,
        dex: 15,
        con: 13,
        int: 14,
        wis: 10,
        cha: 17,
        accent: "#57a492",
        notes: "Patrono: una candela che sussurra. Al momento finge di non sentirla.",
        createdAt: minutesAgo(60 * 24 * 14),
      },
      {
        userId: uid,
        name: "Bramble Thistledown",
        race: "Gnomo",
        charClass: "Druido",
        background: "Eremita",
        alignment: "Neutrale Puro",
        level: 3,
        xp: 2400,
        hp: 24,
        maxHp: 24,
        ac: 13,
        str: 7,
        dex: 14,
        con: 14,
        int: 13,
        wis: 17,
        cha: 10,
        accent: "#93b364",
        notes: "Parla con i tassi. I tassi gli rispondono. Questo preoccupa molto il gruppo.",
        createdAt: minutesAgo(60 * 24 * 9),
      },
    ])
    .returning();
  const [seraphine, torgrim, nyx, bramble] = chars;

  console.log("[seed] Creazione incantesimi…");
  await db.insert(spells).values([
    { userId: uid, characterId: seraphine!.id, name: "Beffa Atroce", level: 0, school: "Ammaliamento", castingTime: "1 azione", range: "18 metri", duration: "Istantanea", components: "V", description: "Un insulto tagliente infligge 1d4 danni psichici e svantaggio al prossimo attacco del bersaglio.", isPrepared: true, createdAt: minutesAgo(60 * 24 * 19) },
    { userId: uid, characterId: seraphine!.id, name: "Parola Guaritrice", level: 1, school: "Invocazione", castingTime: "1 azione bonus", range: "18 metri", duration: "Istantanea", components: "V", description: "Un accordo di guarigione sussurrato a distanza: recupera 1d4 + modificatore Carisma pf.", isPrepared: true, createdAt: minutesAgo(60 * 24 * 19) },
    { userId: uid, characterId: seraphine!.id, name: "Sussurri Dissonanti", level: 1, school: "Ammaliamento", castingTime: "1 azione", range: "18 metri", duration: "Istantanea", components: "V", description: "Una melodia stridente udibile solo al bersaglio; infligge 3d6 danni psichici e lo costringe a fuggire.", createdAt: minutesAgo(60 * 24 * 18) },
    { userId: uid, characterId: nyx!.id, name: "Deflagrazione Occulta", level: 0, school: "Invocazione", castingTime: "1 azione", range: "36 metri", duration: "Istantanea", components: "V, S", description: "Raggi di energia crepitante — 2 dardi a questo livello, 1d10 danni da forza ciascuno.", isPrepared: true, createdAt: minutesAgo(60 * 24 * 13) },
    { userId: uid, characterId: nyx!.id, name: "Hex (Maleficio)", level: 1, school: "Ammaliamento", castingTime: "1 azione bonus", range: "27 metri", duration: "Concentrazione, fino a 1 ora", components: "V, S, M (un occhio pietrificato di tritone)", description: "Maledice un bersaglio: +1d6 danni necrotici per attacco a segno e svantaggio a una prova di caratteristica.", isPrepared: true, createdAt: minutesAgo(60 * 24 * 13) },
    { userId: uid, characterId: nyx!.id, name: "Passo Misterioso", level: 2, school: "Evocazione", castingTime: "1 azione bonus", range: "Personale", duration: "Istantanea", components: "V", description: "Svanisci in una nebbia argentea e riappari fino a 9 metri di distanza.", createdAt: minutesAgo(60 * 24 * 12) },
    { userId: uid, characterId: bramble!.id, name: "Scuro di Luna", level: 2, school: "Invocazione", castingTime: "1 azione", range: "36 metri", duration: "Concentration, fino a 1 minuto", components: "V, S, M (semi di iusquiamo)", description: "Un pilastro di pallida luce argentea infligge 2d10 danni radianti; i mutaforma bruciano più forte.", isPrepared: true, createdAt: minutesAgo(60 * 24 * 8) },
    { userId: uid, characterId: bramble!.id, name: "Parlare con gli Animali", level: 1, school: "Divinazione", castingTime: "1 azione", range: "Personale", duration: "10 minuti", components: "V, S", description: "Essenziale per negoziare con i tassi della foresta.", isPrepared: true, createdAt: minutesAgo(60 * 24 * 8) },
    { userId: uid, characterId: null, name: "Palla di Fuoco", level: 3, school: "Invocazione", castingTime: "1 azione", range: "45 metri", duration: "Istantanea", components: "V, S, M (una pallina di guano di pipistrello e zolfo)", description: "8d6 danni da fuoco in una sfera di 6 metri di raggio. Risolve rapidamente ogni discussione.", createdAt: minutesAgo(60 * 24 * 7) },
    { userId: uid, characterId: null, name: "Controincantesimo", level: 3, school: "Abiurazione", castingTime: "1 reazione", range: "18 metri", duration: "Istantanea", components: "S", description: "Spegne un incantesimo nemico a mezz'aria. Ha salvato la barba di Torgrim più di una volta.", createdAt: minutesAgo(60 * 24 * 6) },
    { userId: uid, characterId: null, name: "Scudo", level: 1, school: "Abiurazione", castingTime: "1 reazione", range: "Personale", duration: "1 round", components: "V, S", description: "+5 alla Classe Armatura (CA) fino al tuo prossimo turno, lanciato tra due battiti di ciglia.", createdAt: minutesAgo(60 * 24 * 5) },
  ]);

  console.log("[seed] Creazione oggetti…");
  await db.insert(items).values([
    { userId: uid, characterId: torgrim!.id, name: "Martello da Guerra della Corte dei Carboni", kind: "Arma", rarity: "Raro", quantity: 1, weight: 2, valueGp: 900, description: "Infligge +1d6 danni da fuoco; vibra vicino alle fucine. Richiede sintonizzazione.", isEquipped: true, createdAt: minutesAgo(60 * 24 * 12) },
    { userId: uid, characterId: torgrim!.id, name: "Armatura a Piastre", kind: "Armatura", rarity: "Comune", quantity: 1, weight: 65, valueGp: 1500, description: "Ammaccata in undici punti diversi. Torgrim dice dodici.", isEquipped: true, createdAt: minutesAgo(60 * 24 * 20) },
    { userId: uid, characterId: seraphine!.id, name: "Pozione di guarigione", kind: "Pozione", rarity: "Comune", quantity: 4, weight: 0.5, valueGp: 50, description: "Recupera 2d4 + 2 pf. Sa di ciliegie e leggero rimpianto.", createdAt: minutesAgo(60 * 24 * 6) },
    { userId: uid, characterId: seraphine!.id, name: "Liuto dalle Corde d'Argento", kind: "Oggetto Magico", rarity: "Non Comune", quantity: 1, weight: 2, valueGp: 350, description: "Fornisce vantaggio alle prove di Intrattenimento sotto la luce lunare.", isEquipped: true, createdAt: minutesAgo(60 * 24 * 15) },
    { userId: uid, characterId: nyx!.id, name: "Bacchetta dei tizzoni", kind: "Oggetto Magico", rarity: "Non Comune", quantity: 1, weight: 1, valueGp: 420, description: "Permette di lanciare Mani Brucianti (2 cariche). Sempre calda al tatto.", isEquipped: true, createdAt: minutesAgo(60 * 24 * 10) },
    { userId: uid, characterId: bramble!.id, name: "Mantello della specie elfica", kind: "Oggetto Magico", rarity: "Non Comune", quantity: 1, weight: 1, valueGp: 600, description: "Fornisce vantaggio alle prove di Furtività; il tessuto sfuma come il crepuscolo.", isEquipped: true, createdAt: minutesAgo(60 * 24 * 8) },
    { userId: uid, characterId: null, name: "Sacco conservante", kind: "Oggetto Magico", rarity: "Non Comune", quantity: 1, weight: 15, valueGp: 800, description: "La dispensa del gruppo. Non inserire oggetti taglienti o fiamme libere.", createdAt: minutesAgo(60 * 24 * 11) },
    { userId: uid, characterId: null, name: "Pergamena di identificazione", kind: "Pergamena", rarity: "Comune", quantity: 2, weight: 0.1, valueGp: 120, description: "Per quell'oggetto maledetto che sicuramente non avremmo dovuto toccare.", createdAt: minutesAgo(60 * 24 * 4) },
    { userId: uid, characterId: null, name: "Corda dell'arrampicata", kind: "Strumento", rarity: "Comune", quantity: 1, weight: 3, valueGp: 25, description: "18 metri; si annoda da sola a comando.", createdAt: minutesAgo(60 * 24 * 9) },
    { userId: uid, characterId: null, name: "Razioni da viaggio", kind: "Razioni", rarity: "Comune", quantity: 9, weight: 2, valueGp: 2, description: "Biscotto salato, carne secca e un pezzo di formaggio sospetto.", createdAt: minutesAgo(60 * 24 * 3) },
    { userId: uid, characterId: null, name: "Amuletto del re annegato", kind: "Invenzione", rarity: "Molto Raro", quantity: 1, weight: 0.2, valueGp: 2200, description: "Sussurra le maree del mare del nord. Non valutato, forse maledetto, sicuramente rubato.", createdAt: minutesAgo(60 * 24 * 2) },
  ]);

  console.log("[seed] Creazione quest…");
  await db.insert(quests).values([
    { userId: uid, title: "Il Cripta Sommersa di Ashara", description: "Trova la cripta sommersa sotto il Lago Veyra, recupera la corona del sole prima che il culto della Campana Profonda la risvegli. Due sigilli su tre trovati.", giver: "Archivista Pell", reward: "1.200 mo + udienza reale", priority: "main", status: "active", createdAt: minutesAgo(60 * 24 * 12) },
    { userId: uid, title: "Lupi al Cancello Est", description: "Qualcosa sta facendo impazzire i lupi — attaccano alla luce del sole. Le tracce indicano una presenza oscura. Riporta la pelliccia del capobranco.", giver: "Capitano Rhea", reward: "300 mo", priority: "side", status: "active", createdAt: minutesAgo(60 * 24 * 5) },
    { userId: uid, title: "Trova il famiglio di Miren", description: "Un drago tascabile di nome Biscuit è fuggito vicino al quartiere degli alchimisti. Risponde ai fischi e all'odore di cannella.", giver: "Miren l'alchimista", reward: "Un favore dell'alchimista", priority: "personal", status: "active", createdAt: minutesAgo(60 * 24 * 2) },
    { userId: uid, title: "Scorta la carovana a Daggerford", description: "Tre carri, un mercante ansioso, zero imboscate. Consegnata intatta.", giver: "Gilda dei Mercanti", reward: "250 mo", priority: "side", status: "completed", createdAt: minutesAgo(60 * 24 * 9), completedAt: minutesAgo(60 * 24 * 7) },
    { userId: uid, title: "Sgombera la cantina dei topi al Cinghiale Ridente", description: "I topi erano in realtà una famiglia di mannari con regolare contratto d'affitto. Risolto fuori tribunale.", giver: "Locandiera Mabel", reward: "Stanze gratis per un mese", priority: "side", status: "completed", createdAt: minutesAgo(60 * 24 * 16), completedAt: minutesAgo(60 * 24 * 15) },
    { userId: uid, title: "La Cripta Sussurrante", description: "Il gruppo ha acceso le candele nere. La cripta ha sussurrato risposte oscure. Torgrim si rifiuta di parlarne.", giver: "Lettera anonima", reward: "Sconosciuto", priority: "main", status: "failed", createdAt: minutesAgo(60 * 24 * 11) },
  ]);

  console.log("[seed] Creazione dadi…");
  const rollRows = [
    { formula: "1d20", diceCount: 1, sides: 20, modifier: 0, results: [17], total: 17, label: "Prova di iniziativa", m: 4 },
    { formula: "1d20+6", diceCount: 1, sides: 20, modifier: 6, results: [20], total: 26, label: "Attacco — zelota del culto", m: 35 },
    { formula: "2d6+3", diceCount: 2, sides: 6, modifier: 3, results: [5, 4], total: 12, label: "Danno — martello da guerra", m: 36 },
    { formula: "1d20+3", diceCount: 1, sides: 20, modifier: 3, results: [1], total: 4, label: "Furtività — Bramble", m: 70 },
    { formula: "8d6", diceCount: 8, sides: 6, modifier: 0, results: [4, 6, 2, 5, 3, 6, 1, 5], total: 32, label: "Palla di Fuoco — il ponte crolla", m: 60 * 5 },
    { formula: "1d20+7", diceCount: 1, sides: 20, modifier: 7, results: [14], total: 21, label: "Persuasione — guardia cittadina", m: 60 * 8 },
    { formula: "4d6", diceCount: 4, sides: 6, modifier: 0, results: [6, 3, 5, 2], total: 16, label: "Attacco furtivo", m: 60 * 26 },
    { formula: "1d20+4", diceCount: 1, sides: 20, modifier: 4, results: [11], total: 15, label: "Tiro salvezza", m: 60 * 27 },
    { formula: "2d8+2", diceCount: 2, sides: 8, modifier: 2, results: [7, 5], total: 14, label: "Cura — Seraphine", m: 60 * 30 },
    { formula: "1d20+2", diceCount: 1, sides: 20, modifier: 2, results: [9], total: 11, label: "Salvezza Costituzione", m: 60 * 49 },
    { formula: "1d100", diceCount: 1, sides: 100, modifier: 0, results: [47], total: 47, label: "Impulso di magia selvaggia", m: 60 * 52 },
    { formula: "1d12+4", diceCount: 1, sides: 12, modifier: 4, results: [12], total: 16, label: "Ascia bipenne critico", m: 60 * 70 },
  ];
  await db.insert(diceRolls).values(
    rollRows.map((r) => ({
      userId: uid,
      formula: r.formula,
      diceCount: r.diceCount,
      sides: r.sides,
      modifier: r.modifier,
      results: r.results,
      total: r.total,
      label: r.label,
      createdAt: minutesAgo(r.m),
    })),
  );
}
