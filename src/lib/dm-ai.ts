import type { AdventureState, Character } from "@/db/schema";
import type { AbilityKey } from "@/lib/dnd";
import { abilityMod, fmtMod, rollDice, rollDie } from "@/lib/dnd";

/* ════════════════════════════════════════════════════════════════
 *   EMBERFALL — DUNGEON MASTER AI
 *
 *   Motore narrativo a STRUTTURA IN ATTI. Ogni avventura ha:
 *     • una MISSIONE con obiettivo, antagonista e ricompensa
 *     • cinque ATTI: Aggancio → Viaggio → Soglia → Confronto → Epilogo
 *     • MEMORIA delle scelte (flag) che modellano scene e finale
 *
 *   Le scelte del giocatore contano davvero: l'approccio scelto
 *   all'inizio (furtivo / diplomatico / diretto) cambia le prove
 *   successive, gli scontri e l'epilogo. Studiare il nemico dà
 *   un vantaggio reale nello scontro finale. Il gesto finale
 *   (grazia o colpo di grazia) determina come viene ricordata
 *   la leggenda.
 * ════════════════════════════════════════════════════════════════ */

type ChoiceKind = "action" | "attack" | "check" | "flee";
type Choice = { id: string; label: string; kind: ChoiceKind };
type Approach = "stealth" | "diplomacy" | "force";

type EnemyTemplate = {
  name: string;
  hp: number;
  ac: number;
  damage: string;
  attackMod: number;
};

type ThemeArc = {
  theme: string;
  titles: string[];
  quest: {
    goal: string;
    antagonist: string;
    objective: string;
    location: string;
    reward: string;
  };
  hook: string;
  approaches: Record<Approach, { label: string; narration: string }>;
  journey: {
    text: Record<Approach, string>;
    check: Record<Approach, { ability: AbilityKey; dc: number; skill: string; success: string; failure: string }>;
    minion: EnemyTemplate & { intro: string };
  };
  threshold: {
    text: string;
    study: { ability: AbilityKey; dc: number; skill: string; success: string; failure: string };
    breach: { ability: AbilityKey; dc: number; skill: string; success: string; failure: string };
    boss: EnemyTemplate;
    bossIntro: (learnedWeakness: boolean) => string;
  };
  resolution: {
    spare: (approach: Approach) => string;
    finish: (approach: Approach) => string;
  };
};

/* ────────────────────────────────────────────────────────────────
 *   CONTENUTO — QUATTRO AVVENTURE COMPLETE
 * ──────────────────────────────────────────────────────────────── */

const THEMES: ThemeArc[] = [
  {
    theme: "foresta",
    titles: ["Il Lupo della Luna Pallida", "L'Ombra su Velrond", "La Maledizione della Pietralunare"],
    quest: {
      goal: "Spezzare la maledizione licantropica che divora il villaggio di Velrond",
      antagonist: "Fenris Ombralunga",
      objective: "la Pietralunare che comanda la maledizione",
      location: "il cuore antico della foresta di Velrond",
      reward: "500 mo e la gratitudine eterna del villaggio",
    },
    hook:
      "Gli anziani di Velrond ti hanno accolto con occhi cerchiati dalla paura. Da tre lune, uomini si trasformano in bestie e sbranano il bestiame — e ora anche i bambini spariscono. La radice del male è **Fenris Ombralunga**, un tempo guardiano della foresta, ora signore dei lupi mannari. Custodisce la **Pietralunare** nel cuore antico del bosco: distruggila, e la maledizione finirà.\n\nLa foresta ti attende, silenziosa e ostile. Come vi entri?",
    approaches: {
      stealth: {
        label: "Muoverti nell'ombra, seguendo i sentieri dei cacciatori",
        narration: "Scegli il silenzio. Ti muovi tra le felci come un respiro trattenuto.",
      },
      diplomacy: {
        label: "Cercare gli spiriti della foresta e chiederne l'aiuto",
        narration: "Scegli la parola. Forse la foresta stessa ha ancora alleati contro Fenris.",
      },
      force: {
        label: "Avanzare deciso, con l'arma sguainata",
        narration: "Scegli la forza. Che i lupi sappiano che un predatore più grande è arrivato.",
      },
    },
    journey: {
      text: {
        stealth:
          "Il tuo passo furtivo ti porta lontano dalle piste battute. Trovi tracce di zampe enormi e, poco oltre, una tana abbandonata piena di ossa. Un lupo sentinella fiuta l'aria a pochi metri da te.",
        diplomacy:
          "Un cervo bianco ti guida a una radura dove un vecchio driade morente sussurra: 'Fenris... era mio amico. Cerca la sua cicatrice d'argento.' Poi un ringhio spezza l'incanto: una sentinella ti ha trovato.",
        force:
          "Non ti nascondi, e la foresta lo nota. I rami scricchiolano di occhi gialli. Non passa molto prima che un lupo mannaro sentinella ti sbarri la strada, attirato dal tuo passo pesante.",
      },
      check: {
        stealth: {
          ability: "dex",
          dc: 13,
          skill: "Furtività",
          success: "Ti muovi senza un fruscio e cogli la sentinella di sorpresa: avrai il primo colpo.",
          failure: "Un ramo si spezza sotto il tuo piede. La sentinella scatta, all'erta.",
        },
        diplomacy: {
          ability: "wis",
          dc: 13,
          skill: "Intuizione",
          success: "Ricordi le parole del driade: 'la cicatrice d'argento'. Un indizio prezioso sul punto debole di Fenris.",
          failure: "Le parole del driade si confondono nella tua mente. La sentinella ti costringe a reagire.",
        },
        force: {
          ability: "str",
          dc: 13,
          skill: "Intimidazione",
          success: "Ruggisci una sfida. La sentinella esita per un istante — abbastanza perché tu prenda l'iniziativa.",
          failure: "La tua sfida attira solo più attenzione. La bestia ti balza addosso.",
        },
      },
      minion: {
        name: "Lupo mannaro sentinella",
        hp: 18,
        ac: 13,
        damage: "1d8+2",
        attackMod: 4,
        intro: "Una creatura a metà tra uomo e lupo si erge sulle zampe posteriori, la bava che gocciola dalle zanne.",
      },
    },
    threshold: {
      text:
        "Oltre la sentinella, il bosco si apre su una radura illuminata da una luce lattea: la **Pietralunare** pulsa su un altare di radici. E davanti ad essa, in piedi, **Fenris Ombralunga** ti aspetta. È più grande di ogni lupo, e i suoi occhi brillano di dolore antico più che di ferocia.\n\nPrima di affrontarlo, come ti prepari?",
      study: {
        ability: "wis",
        dc: 14,
        skill: "Osservazione",
        success: "Studi Fenris: noti una cicatrice d'argento sul fianco sinistro, mai rimarginata. È lì che è vulnerabile.",
        failure: "Fenris si muove troppo, non riesci a leggerne le debolezze. Dovrai affidarti al ferro e alla fortuna.",
      },
      breach: {
        ability: "cha",
        dc: 15,
        skill: "Persuasione",
        success: "Parli all'uomo dentro la bestia. Per un istante Fenris esita, e quell'esitazione sarà la tua apertura.",
        failure: "Le tue parole rimbalzano sulla furia della bestia. Non c'è più tempo per parlare.",
      },
      boss: {
        name: "Fenris Ombralunga",
        hp: 32,
        ac: 14,
        damage: "1d10+2",
        attackMod: 5,
      },
      bossIntro: (weak) =>
        weak
          ? "Fenris ulula alla luna e carica. Ma tu conosci la sua cicatrice d'argento — miri lì, dove la maledizione lo ha ferito per primo."
          : "Fenris ulula alla luna e carica, un uragano di pelo e zanne. Dovrai colpire duro e sperare.",
    },
    resolution: {
      spare: () =>
        "Con Fenris a terra, sollevi la Pietralunare e la spezzi sul suo cuore invece che sulla sua gola. La maledizione lo abbandona: sotto il pelo riappare un vecchio guardiano, in lacrime. 'Grazie,' sussurra, 'per aver visto l'uomo.' Velrond ti canterà come colui che ha guarito, non ucciso.",
      finish: () =>
        "Spezzi la Pietralunare e con essa la vita di Fenris. La maledizione si dissolve in polvere d'argento. Velrond è salvo, e il tuo nome sarà inciso come il cacciatore che ha posto fine all'incubo. Ma nelle notti di luna piena, ricorderai gli occhi umani della bestia.",
    },
  },

  {
    theme: "cripta",
    titles: ["La Corona di Ashara", "Il Sacerdote delle Ossa", "I Sepolcri Sussurranti"],
    quest: {
      goal: "Recuperare la Corona di Ashara prima che il culto la usi per risvegliare i morti",
      antagonist: "Malachar il Discepolo",
      objective: "la Corona di Ashara",
      location: "i sepolcri dimenticati sotto il Lago Veyra",
      reward: "800 mo e un favore della corona reale",
    },
    hook:
      "L'Archivista Pell ti ha mostrato una mappa tremante: il culto della **Campana Profonda** sta per raggiungere la **Corona di Ashara**, sepolta sotto il Lago Veyra. Con essa, il loro capo **Malachar il Discepolo** potrà comandare un esercito di non-morti. Devi arrivare prima.\n\nLa cripta ti inghiotte in un gelo che sa di secoli. Come procedi nell'oscurità?",
    approaches: {
      stealth: {
        label: "Spegnere la torcia e muoverti al buio, come i morti",
        narration: "Scegli l'ombra. Meglio essere presi per uno spettro che per un intruso.",
      },
      diplomacy: {
        label: "Leggere le iscrizioni per capire i riti della cripta",
        narration: "Scegli il sapere. Ogni pietra di questo luogo racconta una regola da rispettare.",
      },
      force: {
        label: "Sfondare i cancelli e avanzare senza esitazioni",
        narration: "Scegli la forza. Non c'è tempo per la delicatezza quando un culto ti precede.",
      },
    },
    journey: {
      text: {
        stealth:
          "Al buio, i tuoi occhi si adattano. Superi trappole a spuntoni che avresti attivato con la luce. Ma nel silenzio senti un raschiare di ossa: un custode del culto pattuglia il corridoio.",
        diplomacy:
          "Le iscrizioni rivelano un avvertimento: 'La Corona brucia chi non porta il sigillo.' Prezioso. Ma mentre leggi, un guardiano scheletrico del culto emerge da una nicchia.",
        force:
          "I cancelli cedono con fragore, e il fragore risveglia i morti. Non fai in tempo a fare tre passi che un guardiano del culto ti si para davanti, spada levata.",
      },
      check: {
        stealth: {
          ability: "dex",
          dc: 13,
          skill: "Furtività",
          success: "Ti muovi come nebbia e sorprendi il custode di spalle: tuo il primo colpo.",
          failure: "Un teschio rotola sotto il tuo piede. Il custode si volta di scatto.",
        },
        diplomacy: {
          ability: "int",
          dc: 14,
          skill: "Arcano",
          success: "Comprendi il sigillo del culto: saprai come indebolire i loro servi non-morti.",
          failure: "Le rune restano un enigma. Il guardiano non aspetta che tu capisca.",
        },
        force: {
          ability: "str",
          dc: 13,
          skill: "Atletica",
          success: "Rovesci una colonna sul cammino del guardiano, guadagnando la posizione migliore.",
          failure: "La tua foga ti fa scivolare sul ghiaccio nero. Il guardiano è già su di te.",
        },
      },
      minion: {
        name: "Guardiano del culto",
        hp: 16,
        ac: 13,
        damage: "1d8+2",
        attackMod: 4,
        intro: "Uno scheletro avvolto in una tunica nera stringe una lama incisa di rune sanguigne.",
      },
    },
    threshold: {
      text:
        "Il corridoio sfocia in una camera sepolcrale immensa. Al centro, sospesa sopra un sarcofago, brilla la **Corona di Ashara**. E china su di essa, in preghiera blasfema, c'è **Malachar il Discepolo**, la pelle tesa sul cranio, gli occhi due braci violette.\n\nNon ti ha ancora visto. Come sfrutti il vantaggio?",
      study: {
        ability: "int",
        dc: 14,
        skill: "Arcano",
        success: "Riconosci il rituale: Malachar è legato alla Campana. Se colpisci quando la sua magia si carica, sarà esposto.",
        failure: "La magia di Malachar è troppo aliena per essere prevista. Dovrai affrontarlo alla cieca.",
      },
      breach: {
        ability: "dex",
        dc: 15,
        skill: "Furtività",
        success: "Ti avvicini in silenzio fino a un tiro di lancio: il primo colpo sarà una pugnalata a tradimento.",
        failure: "Malachar percepisce un cuore vivo nella sua cripta e si volta, gli occhi in fiamme.",
      },
      boss: {
        name: "Malachar il Discepolo",
        hp: 32,
        ac: 14,
        damage: "1d8+3",
        attackMod: 5,
      },
      bossIntro: (weak) =>
        weak
          ? "Malachar solleva la Corona e la Campana risuona nella sua mente. Ma tu conosci il ritmo del rituale: colpirai quando è scoperto."
          : "Malachar solleva la Corona e un coro di voci morte riempie la cripta. La battaglia per l'anima di questo luogo ha inizio.",
    },
    resolution: {
      spare: () =>
        "Malachar crolla, la Corona che gli sfugge di mano. Potresti finirlo, ma gli strappi invece la Campana dal collo: senza di essa è solo un vecchio spezzato. Lo consegni ai giudici reali vivo, perché confessi i nomi del culto. La Corona torna al suo sarcofago, e tu con essa la pace dei morti.",
      finish: () =>
        "Il tuo colpo finale spegne le braci violette negli occhi di Malachar. Il culto perde la sua guida e la Corona di Ashara è al sicuro. La corona reale ti ricompenserà con oro e onori — ma la Campana Profonda, da qualche parte, ha smesso di suonare solo per ora.",
    },
  },

  {
    theme: "locanda",
    titles: ["La Congiura del Cinghiale", "La Notte delle Maschere", "Il Veleno nel Boccale"],
    quest: {
      goal: "Sventare la congiura della Gilda dei Ladri prima che avveleni il borgomastro",
      antagonist: "Vex la Vipera",
      objective: "le prove del complotto",
      location: "i vicoli e i sotterranei di Cardolan",
      reward: "400 mo e il favore del borgomastro",
    },
    hook:
      "Una lettera cifrata trovata al Cinghiale Ridente parla chiaro: stanotte la Gilda dei Ladri, guidata da **Vex la Vipera**, avvelenerà il borgomastro al banchetto. Hai poche ore per trovare le **prove del complotto** e fermarli. La locanda brulica di volti sospetti.\n\nDa dove cominci le indagini?",
    approaches: {
      stealth: {
        label: "Intrufolarti nel retro per origliare la Gilda",
        narration: "Scegli il silenzio. I segreti migliori si sentono da dietro una porta socchiusa.",
      },
      diplomacy: {
        label: "Sciogliere le lingue con parole e monete",
        narration: "Scegli l'astuzia sociale. Ogni ubriaco è una fonte, se sai come chiedere.",
      },
      force: {
        label: "Afferrare per il bavero il ladro più nervoso",
        narration: "Scegli la maniera dura. A volte la paura parla più in fretta dell'oro.",
      },
    },
    journey: {
      text: {
        stealth:
          "Ti infili nel corridoio delle cucine. Dietro una porta senti Vex impartire ordini: 'Il veleno nel vino rosso, solo la coppa del borgomastro.' Ma un tagliagole di guardia ti scopre nell'ombra.",
        diplomacy:
          "Qualche moneta e un sorriso, e la serva ti confida: 'Il vino rosso, signore, non bevetelo.' Un indizio d'oro. Ma un membro della Gilda ha notato la vostra conversazione e si avvicina, mano al pugnale.",
        force:
          "Sollevi il borsaiolo per il colletto. Balbetta 'il-il vino rosso!' prima che il suo compare intervenga con la lama sguainata per farlo tacere.",
      },
      check: {
        stealth: {
          ability: "dex",
          dc: 13,
          skill: "Furtività",
          success: "Ti fondi con le ombre del corridoio: colpirai per primo, prima che dia l'allarme.",
          failure: "Un mestolo cade con fragore. Il tagliagole ti individua subito.",
        },
        diplomacy: {
          ability: "cha",
          dc: 13,
          skill: "Inganno",
          success: "Fingi di essere uno di loro abbastanza a lungo da scoprire dove Vex tiene le prove.",
          failure: "La tua copertura vacilla. Il sicario capisce e attacca.",
        },
        force: {
          ability: "str",
          dc: 13,
          skill: "Intimidazione",
          success: "La tua stretta terrorizza il borsaiolo, che ti spinge tra le braccia il complice impreparato.",
          failure: "Il borsaiolo si divincola e il suo compare ti coglie di sorpresa.",
        },
      },
      minion: {
        name: "Sicario della Gilda",
        hp: 15,
        ac: 12,
        damage: "1d8+1",
        attackMod: 3,
        intro: "Un uomo dal volto coperto estrae due pugnali gemelli, muovendosi con la grazia letale di chi uccide per mestiere.",
      },
    },
    threshold: {
      text:
        "Segui le tracce fino ai sotterranei sotto la locanda, dove la Gilda tiene i suoi segreti. In una stanza illuminata da candele, **Vex la Vipera** sigilla una fiala di veleno. Sul tavolo, i documenti che provano tutto: i **nomi dei congiurati**.\n\nCome affronti la situazione?",
      study: {
        ability: "wis",
        dc: 14,
        skill: "Intuizione",
        success: "Osservi Vex: si affida troppo al pugnale avvelenato nella destra. Disarma quella, e sarà tua.",
        failure: "Vex è imprevedibile come il rettile da cui prende nome. Nessuna debolezza evidente.",
      },
      breach: {
        ability: "dex",
        dc: 15,
        skill: "Rapidità di mano",
        success: "Sfili silenziosamente i documenti dal tavolo: qualunque cosa accada, le prove sono al sicuro.",
        failure: "La tua mano urta un candeliere. Vex si volta di scatto, pugnale pronto.",
      },
      boss: {
        name: "Vex la Vipera",
        hp: 30,
        ac: 14,
        damage: "1d8+3",
        attackMod: 5,
      },
      bossIntro: (weak) =>
        weak
          ? "Vex sibila e attacca con il pugnale avvelenato. Ma tu sai dove guardare: miri alla destra, per disarmare il veleno."
          : "Vex sibila 'Un altro eroe da seppellire' e ti si avventa contro con due lame che luccicano di veleno.",
    },
    resolution: {
      spare: () =>
        "Vex cade, disarmata, il veleno rovesciato sul pavimento. Invece di ucciderla, la consegni con le prove alle guardie del borgomastro. In cambio della vita, tradirà l'intera Gilda. Cardolan dormirà più sicura, e tu avrai un debito riscattabile nel mondo dell'ombra.",
      finish: () =>
        "L'ultimo affondo di Vex manca; il tuo no. La Vipera cade sul suo stesso veleno. Porti le prove al banchetto appena in tempo: il borgomastro rovescia la coppa avvelenata e ti nomina eroe di Cardolan. La Gilda, decapitata, si scioglierà nella notte.",
    },
  },

  {
    theme: "montagna",
    titles: ["Le Cime dell'Ombra", "Il Guardiano di Pietra", "Il Valico Insanguinato"],
    quest: {
      goal: "Liberare il valico dei Monti dell'Ombra dal gargoyle antico che divora i viaggiatori",
      antagonist: "Groll Pietrasangue",
      objective: "la chiave di volta che anima il gargoyle",
      location: "il valico più alto dei Monti dell'Ombra",
      reward: "600 mo dalla gilda dei mercanti",
    },
    hook:
      "Le carovane non passano più il valico dei Monti dell'Ombra: qualcosa le fa a pezzi tra le rocce. I sopravvissuti parlano di **Groll Pietrasangue**, un gargoyle antico risvegliato da una **chiave di volta** magica incastonata nel suo petto. Distruggi la chiave, e la creatura tornerà pietra inerte.\n\nIl vento gelido ti sferza mentre inizi la salita. Come affronti la montagna?",
    approaches: {
      stealth: {
        label: "Salire con l'imbrago lungo la parete nord, fuori vista",
        narration: "Scegli la via nascosta. Groll sorveglia il sentiero, non la roccia nuda.",
      },
      diplomacy: {
        label: "Cercare l'eremita che vive sul valico",
        narration: "Scegli la saggezza. Chi vive quassù conosce i segreti della pietra viva.",
      },
      force: {
        label: "Salire dritto per il sentiero, sfidando il valico",
        narration: "Scegli la via diretta. Che Groll sappia che qualcuno è venuto a saldare il conto.",
      },
    },
    journey: {
      text: {
        stealth:
          "La parete nord è brutale ma deserta. A metà salita raggiungi una cengia — e ci trovi un gargoyle minore acquattato, una sentinella di pietra che apre gli occhi al tuo arrivo.",
        diplomacy:
          "L'eremita, avvolto in pellicce, ti accoglie con tè bollente. 'La chiave di volta,' dice, 'brilla prima che Groll colpisca. Colpisci allora.' Poi indica dietro di te: una sentinella di pietra ci ha seguiti.",
        force:
          "Sali per il sentiero senza nasconderti, e il valico risponde: una sentinella di pietra si stacca da una guglia e piomba sul cammino, ali spiegate.",
      },
      check: {
        stealth: {
          ability: "dex",
          dc: 14,
          skill: "Acrobazia",
          success: "Ti issi sulla cengia con un balzo silenzioso, in posizione di vantaggio sulla sentinella.",
          failure: "Una scaglia di roccia si stacca sotto la tua presa. La sentinella si desta furiosa.",
        },
        diplomacy: {
          ability: "wis",
          dc: 13,
          skill: "Sopravvivenza",
          success: "Segui il consiglio dell'eremita e individui il bagliore della chiave: saprai quando colpire Groll.",
          failure: "Il gelo ti confonde le idee. Il consiglio dell'eremita ti sfugge quando la sentinella attacca.",
        },
        force: {
          ability: "con",
          dc: 13,
          skill: "Vigore",
          success: "Resisti alla furia del vento e affronti la sentinella con i piedi ben saldi: tuo il primo colpo.",
          failure: "Una raffica ti sbilancia sull'orlo del baratro proprio mentre la sentinella carica.",
        },
      },
      minion: {
        name: "Sentinella di pietra",
        hp: 19,
        ac: 15,
        damage: "1d10+2",
        attackMod: 5,
        intro: "Una statua alata dai lineamenti demoniaci si anima con uno stridore di granito, gli artigli pronti.",
      },
    },
    threshold: {
      text:
        "Superata la sentinella, raggiungi la sommità del valico. Lì, appollaiato su un arco di roccia, ti attende **Groll Pietrasangue**: enorme, le ali che oscurano il sole pallido, la **chiave di volta** che pulsa di luce rossa nel suo petto di pietra.\n\nPrima dell'urto finale, come ti prepari?",
      study: {
        ability: "int",
        dc: 14,
        skill: "Indagare",
        success: "Studi il ritmo di Groll: la chiave di volta si illumina un istante prima di ogni carica, lasciando il petto scoperto.",
        failure: "Groll è troppo veloce per la sua mole. Non riesci a leggerne lo schema d'attacco.",
      },
      breach: {
        ability: "str",
        dc: 15,
        skill: "Atletica",
        success: "Rovesci un masso lungo il pendio, costringendo Groll a schivare e perdendo lui la posizione elevata.",
        failure: "Il masso non si muove. Groll spicca il volo indisturbato, pronto a piombarti addosso.",
      },
      boss: {
        name: "Groll Pietrasangue",
        hp: 34,
        ac: 14,
        damage: "1d10+2",
        attackMod: 5,
      },
      bossIntro: (weak) =>
        weak
          ? "Groll ruggisce e la chiave di volta lampeggia — il segnale che aspettavi. Miri al petto scoperto nell'istante prima della carica."
          : "Groll ruggisce e piomba dal cielo come una valanga di pietra. Dovrai reggere l'urto e trovare la chiave da solo.",
    },
    resolution: {
      spare: () =>
        "Con Groll a terra, strappi la chiave di volta dal suo petto invece di frantumarlo. La creatura si accascia, di nuovo statua inerte ma intatta — un guardiano che un giorno, forse, potrà essere ridestato per una causa giusta. Il valico è libero, e le carovane torneranno a cantare il tuo nome.",
      finish: () =>
        "Frantumi la chiave di volta con un colpo secco. Groll si spegne con un ultimo gemito di roccia e si sgretola in polvere sul valico. La via è libera per sempre. I mercanti ti pagheranno profumatamente, e il passo porterà d'ora in poi il tuo nome.",
    },
  },
];

/* ────────────────────────────────────────────────────────────────
 *   BOTTINO
 * ──────────────────────────────────────────────────────────────── */

const LOOT_TABLE: { name: string; rarity: string; description: string; weight: number }[] = [
  { name: "Pozione di guarigione", rarity: "Comune", description: "2d4+2 punti ferita. Sa di ciliegie e rimpianto.", weight: 30 },
  { name: "Pozione di forza del gigante", rarity: "Raro", description: "La tua Forza diventa 21 per 1 ora.", weight: 8 },
  { name: "Pugnale di mezzanotte", rarity: "Non Comune", description: "+1 ai danni nell'oscurità totale.", weight: 12 },
  { name: "Amuleto della fortuna", rarity: "Raro", description: "Ritira un 1 naturale una volta al giorno.", weight: 6 },
  { name: "Pergamena di Palla di Fuoco", rarity: "Non Comune", description: "8d6 danni in una sfera. Usabile una volta.", weight: 10 },
  { name: "Gemma rubino incantata", rarity: "Molto Raro", description: "Vale 1000 mo, ma sussurra al proprietario.", weight: 4 },
  { name: "Mantello del gatto", rarity: "Non Comune", description: "Atterri sempre in piedi.", weight: 8 },
  { name: "Monete d'oro antiche", rarity: "Comune", description: "50 mo coniate in un impero scomparso.", weight: 15 },
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function pickLoot() {
  const total = LOOT_TABLE.reduce((s, l) => s + l.weight, 0);
  let r = Math.random() * total;
  for (const l of LOOT_TABLE) {
    if ((r -= l.weight) <= 0) return { name: l.name, rarity: l.rarity, description: l.description };
  }
  const f = LOOT_TABLE[0]!;
  return { name: f.name, rarity: f.rarity, description: f.description };
}

function parseDamageFormula(formula: string): number {
  const m = formula.match(/^(\d+)d(\d+)([+-]\d+)?$/);
  if (!m) return 5;
  const count = parseInt(m[1]!, 10);
  const sides = parseInt(m[2]!, 10);
  const mod = parseInt(m[3] ?? "0", 10);
  return rollDice(count, sides).reduce((s, n) => s + n, 0) + mod;
}

function themeOf(state: AdventureState): ThemeArc {
  const t = String(state.flags.theme ?? "foresta");
  return THEMES.find((x) => x.theme === t) ?? THEMES[0]!;
}

function approachOf(state: AdventureState): Approach {
  const a = String(state.flags.approach ?? "force");
  return (["stealth", "diplomacy", "force"].includes(a) ? a : "force") as Approach;
}

function rollCheck(character: Character, ability: AbilityKey, dc: number) {
  const roll = rollDie(20);
  const mod = abilityMod(character[ability]);
  const total = roll + mod;
  return { roll, mod, total, success: total >= dc, dc, formula: `1d20${fmtMod(mod)}` };
}

/* ────────────────────────────────────────────────────────────────
 *   APERTURA — ATTO 1: AGGANCIO
 * ──────────────────────────────────────────────────────────────── */

export function buildOpeningScene(character: Character): { state: AdventureState; opening: string } {
  const arc = pick(THEMES);
  const opening = `${arc.hook}\n\n*Sei ${character.name}, ${character.race} ${character.charClass} di livello ${character.level}.*`;

  // Soglia minima di PF per l'avventura: garantisce che anche un eroe di
  // basso livello possa reggere un vero scontro con l'antagonista, scalando
  // comunque con la scheda reale del personaggio.
  const adventureMaxHp = Math.max(character.maxHp, 30 + character.level * 4);

  return {
    state: {
      scene: opening,
      sceneType: "choice",
      stage: "hook",
      quest: { ...arc.quest },
      choices: [
        { id: "approach:stealth", label: arc.approaches.stealth.label, kind: "action" },
        { id: "approach:diplomacy", label: arc.approaches.diplomacy.label, kind: "action" },
        { id: "approach:force", label: arc.approaches.force.label, kind: "action" },
      ],
      enemy: null,
      playerHp: adventureMaxHp,
      playerMaxHp: adventureMaxHp,
      flags: { theme: arc.theme },
      turn: 1,
      xpEarned: 0,
      lootFound: [],
    },
    opening,
  };
}

export function adventureTitle(_character: Character, theme: string): string {
  const arc = THEMES.find((t) => t.theme === theme) ?? THEMES[0]!;
  return pick(arc.titles);
}

/* ────────────────────────────────────────────────────────────────
 *   AVANZAMENTO
 * ──────────────────────────────────────────────────────────────── */

export type TurnResult = {
  nextState: AdventureState;
  narration: string;
  rollInfo?: { formula: string; results: number[]; total: number; dc?: number; success?: boolean };
};

export function advanceAdventure(
  currentState: AdventureState,
  choice: Choice,
  character: Character,
): TurnResult {
  // Combattimento in corso
  if (currentState.sceneType === "combat" && currentState.enemy) {
    if (choice.id === "flee") return handleFlee(currentState, character);
    return handleCombatTurn(currentState, character);
  }

  const stage = currentState.stage ?? "hook";
  switch (stage) {
    case "hook":
      return resolveHook(currentState, choice, character);
    case "journey":
      return resolveJourney(currentState, choice, character);
    case "threshold":
      return resolveThreshold(currentState, choice, character);
    case "resolution":
      return resolveResolution(currentState, choice);
    default:
      return resolveHook(currentState, choice, character);
  }
}

/* ── ATTO 1 → 2: scelta dell'approccio ─────────────────────────── */

function resolveHook(state: AdventureState, choice: Choice, _character: Character): TurnResult {
  const arc = themeOf(state);
  const approach: Approach = choice.id.startsWith("approach:")
    ? (choice.id.split(":")[1] as Approach)
    : "force";
  const app = arc.approaches[approach];

  const scene = `${app.narration}\n\n${arc.journey.text[approach]}`;

  return {
    nextState: {
      ...state,
      scene,
      sceneType: "choice",
      stage: "journey",
      turn: state.turn + 1,
      xpEarned: state.xpEarned + 25,
      flags: { ...state.flags, approach },
      choices: [
        { id: "journey:check", label: journeyCheckLabel(arc, approach), kind: "check" },
        { id: "journey:rush", label: "Affrontare subito la minaccia", kind: "action" },
      ],
    },
    narration: `Hai scelto un approccio ${approachLabel(approach)}. La tua decisione plasmerà ciò che verrà.`,
  };
}

/* ── ATTO 2 → combattimento minion → 3 ─────────────────────────── */

function resolveJourney(state: AdventureState, choice: Choice, character: Character): TurnResult {
  const arc = themeOf(state);
  const approach = approachOf(state);

  let narration = "";
  let rollInfo: TurnResult["rollInfo"];
  const flags = { ...state.flags };

  if (choice.kind === "check") {
    const c = arc.journey.check[approach];
    const r = rollCheck(character, c.ability, c.dc);
    rollInfo = { formula: r.formula, results: [r.roll], total: r.total, dc: r.dc, success: r.success };
    if (r.success) {
      flags.advantage = true; // primo colpo nello scontro col minion
      narration = `Prova di ${c.skill}: ${r.roll}${fmtMod(r.mod)} = ${r.total} vs CD ${r.dc}. Successo! ${c.success}`;
    } else {
      narration = `Prova di ${c.skill}: ${r.roll}${fmtMod(r.mod)} = ${r.total} vs CD ${r.dc}. Fallimento. ${c.failure}`;
    }
  } else {
    narration = "Ti getti avanti senza esitazione. Il nemico ti nota subito.";
  }

  // Inizia lo scontro con il minion
  const minion = arc.journey.minion;
  const advantageNote = flags.advantage ? "\n\n*Hai l'iniziativa: colpirai per primo.*" : "";

  return {
    nextState: {
      ...state,
      scene: `${minion.intro}${advantageNote}`,
      sceneType: "combat",
      stage: "journey",
      enemy: { name: minion.name, hp: minion.hp, maxHp: minion.hp, ac: minion.ac, damage: minion.damage, attackMod: minion.attackMod, isBoss: false },
      turn: state.turn + 1,
      xpEarned: state.xpEarned + (choice.kind === "check" ? 25 : 10),
      flags: { ...flags, combatRole: "minion" },
      choices: [
        { id: "attack", label: `Attaccare ${minion.name}`, kind: "attack" },
        { id: "flee", label: "Ritirarti per riprovare l'approccio", kind: "flee" },
      ],
    },
    narration,
    rollInfo,
  };
}

/* ── ATTO 3 → confronto col boss ───────────────────────────────── */

function buildThresholdScene(state: AdventureState): AdventureState {
  const arc = themeOf(state);
  return {
    ...state,
    scene: arc.threshold.text,
    sceneType: "choice",
    stage: "threshold",
    enemy: null,
    choices: [
      { id: "threshold:study", label: `Studiare ${arc.quest.antagonist} per trovarne il punto debole`, kind: "check" },
      { id: "threshold:breach", label: thresholdBreachLabel(arc), kind: "check" },
      { id: "threshold:charge", label: `Caricare subito ${arc.quest.antagonist}`, kind: "action" },
    ],
  };
}

function resolveThreshold(state: AdventureState, choice: Choice, character: Character): TurnResult {
  const arc = themeOf(state);
  const flags = { ...state.flags };
  let narration = "";
  let rollInfo: TurnResult["rollInfo"];

  if (choice.id === "threshold:study" && choice.kind === "check") {
    const c = arc.threshold.study;
    const r = rollCheck(character, c.ability, c.dc);
    rollInfo = { formula: r.formula, results: [r.roll], total: r.total, dc: r.dc, success: r.success };
    if (r.success) {
      flags.learnedWeakness = true;
      narration = `Prova di ${c.skill}: ${r.roll}${fmtMod(r.mod)} = ${r.total} vs CD ${r.dc}. Successo! ${c.success}`;
    } else {
      narration = `Prova di ${c.skill}: ${r.roll}${fmtMod(r.mod)} = ${r.total} vs CD ${r.dc}. Fallimento. ${c.failure}`;
    }
  } else if (choice.id === "threshold:breach" && choice.kind === "check") {
    const c = arc.threshold.breach;
    const r = rollCheck(character, c.ability, c.dc);
    rollInfo = { formula: r.formula, results: [r.roll], total: r.total, dc: r.dc, success: r.success };
    if (r.success) {
      flags.firstStrike = true;
      narration = `Prova di ${c.skill}: ${r.roll}${fmtMod(r.mod)} = ${r.total} vs CD ${r.dc}. Successo! ${c.success}`;
    } else {
      narration = `Prova di ${c.skill}: ${r.roll}${fmtMod(r.mod)} = ${r.total} vs CD ${r.dc}. Fallimento. ${c.failure}`;
    }
  } else {
    narration = `Carichi ${arc.quest.antagonist} senza preparazione. Il coraggio dovrà bastare.`;
  }

  // Inizia lo scontro col boss — la conoscenza del punto debole lo indebolisce davvero
  const learnedWeakness = Boolean(flags.learnedWeakness);
  const boss = arc.threshold.boss;
  const bossHp = learnedWeakness ? Math.round(boss.hp * 0.75) : boss.hp;
  const firstStrikeNote = flags.firstStrike ? "\n\n*Hai un colpo a sorpresa: colpirai per primo.*" : "";
  const weakNote = learnedWeakness ? "\n\n*Conosci il suo punto debole: i tuoi colpi saranno più precisi.*" : "";

  return {
    nextState: {
      ...state,
      scene: `${arc.threshold.bossIntro(learnedWeakness)}${firstStrikeNote}${weakNote}`,
      sceneType: "combat",
      stage: "confrontation",
      enemy: { name: boss.name, hp: bossHp, maxHp: bossHp, ac: boss.ac, damage: boss.damage, attackMod: boss.attackMod, isBoss: true },
      turn: state.turn + 1,
      xpEarned: state.xpEarned + 40,
      flags: { ...flags, combatRole: "boss", advantage: Boolean(flags.firstStrike) },
      choices: [
        { id: "attack", label: `Attaccare ${boss.name}`, kind: "attack" },
        { id: "flee", label: "Ritirarti dallo scontro", kind: "flee" },
      ],
    },
    narration,
    rollInfo,
  };
}

/* ── ATTO 5: epilogo — grazia o colpo di grazia ────────────────── */

function buildResolutionChoice(state: AdventureState): AdventureState {
  const arc = themeOf(state);
  return {
    ...state,
    scene: `${arc.quest.antagonist} è a terra, sconfitto, alla tua mercé. Hai **${arc.quest.objective}** a portata di mano. Come concludi questa storia?`,
    sceneType: "choice",
    stage: "resolution",
    enemy: null,
    choices: [
      { id: "end:spare", label: "Mostrare clemenza e risparmiarlo", kind: "action" },
      { id: "end:finish", label: "Dare il colpo di grazia", kind: "action" },
    ],
  };
}

function resolveResolution(state: AdventureState, choice: Choice): TurnResult {
  const arc = themeOf(state);
  const approach = approachOf(state);
  const spared = choice.id === "end:spare";
  const epilogue = spared ? arc.resolution.spare(approach) : arc.resolution.finish(approach);

  const bonusXp = 150 + (state.flags.learnedWeakness ? 50 : 0) + (spared ? 25 : 0);
  const finalLoot = pickLoot();

  const ending = spared
    ? `Missione compiuta con clemenza: ${arc.quest.goal.toLowerCase()}.`
    : `Missione compiuta: ${arc.quest.goal.toLowerCase()}.`;

  return {
    nextState: {
      ...state,
      scene: `${epilogue}\n\nTra le spoglie della tua impresa recuperi **${arc.quest.objective}** e **${finalLoot.name}** (${finalLoot.rarity}). ${finalLoot.description}\n\nRicompensa: ${arc.quest.reward}.`,
      sceneType: "victory",
      stage: "resolution",
      enemy: null,
      turn: state.turn + 1,
      xpEarned: state.xpEarned + bonusXp,
      lootFound: [...state.lootFound, finalLoot],
      ending,
    },
    narration: spared
      ? `Hai scelto la clemenza. La tua leggenda parlerà di misericordia. (+${bonusXp} PE)`
      : `Hai posto fine alla minaccia. La tua leggenda parlerà di giustizia. (+${bonusXp} PE)`,
  };
}

/* ────────────────────────────────────────────────────────────────
 *   COMBATTIMENTO
 * ──────────────────────────────────────────────────────────────── */

/**
 * Soglie di bilanciamento per l'avventura: garantiscono uno scontro equo
 * anche per eroi con scheda debole (CA o caratteristiche basse).
 */
function effectiveAc(character: Character): number {
  return Math.max(character.ac, 13);
}
function effectiveAttackMod(character: Character): number {
  return Math.max(abilityMod(character.str), abilityMod(character.dex), 2);
}

function handleCombatTurn(state: AdventureState, character: Character): TurnResult {
  const enemy = state.enemy!;
  const nextTurn = state.turn + 1;
  const flags = { ...state.flags };

  const learnedWeakness = Boolean(flags.learnedWeakness) && enemy.isBoss;
  const hasAdvantage = Boolean(flags.advantage);
  const playerAc = effectiveAc(character);

  // Tiro per colpire del giocatore
  const attackMod = effectiveAttackMod(character);
  const weaknessBonus = learnedWeakness ? 2 : 0;
  const attackRoll = rollDie(20);
  const attackTotal = attackRoll + attackMod + 2 + weaknessBonus; // +2 competenza
  const isCrit = attackRoll === 20;
  const isFumble = attackRoll === 1;
  const hitEnemy = isCrit || (!isFumble && attackTotal >= enemy.ac);

  const damageDice = isCrit ? "2d8" : "1d8";
  const playerDamage = hitEnemy ? parseDamageFormula(damageDice) + attackMod + weaknessBonus : 0;
  const newEnemyHp = Math.max(0, enemy.hp - playerDamage);

  const attackRollInfo = {
    formula: `1d20${fmtMod(attackMod + 2 + weaknessBonus)}`,
    results: [attackRoll],
    total: attackTotal,
    dc: enemy.ac,
    success: hitEnemy,
  };

  // Nemico sconfitto
  if (newEnemyHp <= 0) {
    if (enemy.isBoss) {
      // Vai all'epilogo (scelta grazia/colpo di grazia)
      const scene = buildResolutionChoice({ ...state, enemy: null, flags });
      return {
        nextState: { ...scene, turn: nextTurn, xpEarned: state.xpEarned + 100 },
        narration: isCrit
          ? `COLPO CRITICO! ${enemy.name} crolla, sopraffatto.`
          : `${enemy.name} è sconfitto! La minaccia è quasi finita.`,
        rollInfo: attackRollInfo,
      };
    }
    // Minion sconfitto → soglia. Recuperi il fiato prima del confronto finale.
    const xpReward = 80;
    const loot = Math.random() < 0.35 ? pickLoot() : null;
    const healed = Math.min(
      state.playerMaxHp,
      state.playerHp + Math.ceil((state.playerMaxHp - state.playerHp) * 0.5) + 4,
    );
    const healNote = healed > state.playerHp ? ` Ti concedi un momento per riprendere fiato (+${healed - state.playerHp} pf).` : "";
    const threshold = buildThresholdScene({
      ...state,
      playerHp: healed,
      flags: { ...flags, advantage: false, combatRole: "" },
      lootFound: loot ? [...state.lootFound, loot] : state.lootFound,
    });
    return {
      nextState: {
        ...threshold,
        turn: nextTurn,
        xpEarned: state.xpEarned + xpReward,
        scene: loot
          ? `Hai la meglio!${healNote} ${threshold.scene}\n\nTra i resti del nemico recuperi: **${loot.name}** (${loot.rarity}). ${loot.description}`
          : `Hai la meglio!${healNote} ${threshold.scene}`,
      },
      narration: isCrit
        ? `COLPO CRITICO! ${enemy.name} è annientato. (+${xpReward} PE)`
        : `${enemy.name} è sconfitto! Prosegui verso l'obiettivo. (+${xpReward} PE)`,
      rollInfo: attackRollInfo,
    };
  }

  // Il nemico contrattacca — se il giocatore aveva l'iniziativa, salta il primo contrattacco
  if (hasAdvantage) {
    return {
      nextState: {
        ...state,
        scene: `${hitEnemy ? `Colpisci per primo ${enemy.name} infliggendo ${playerDamage} danni!` : `Il tuo colpo d'apertura manca ${enemy.name} di un soffio.`} Sfruttando la sorpresa, ${enemy.name} non riesce ancora a reagire.\n\n${enemy.name}: ${newEnemyHp}/${enemy.maxHp} pf.`,
        sceneType: "combat",
        enemy: { ...enemy, hp: newEnemyHp },
        turn: nextTurn,
        flags: { ...flags, advantage: false },
        choices: [
          { id: "attack", label: `Attaccare ancora ${enemy.name}`, kind: "attack" },
          { id: "flee", label: "Ritirarti", kind: "flee" },
        ],
      },
      narration: `${isCrit ? "Colpo critico! " : ""}${hitEnemy ? `Iniziativa sfruttata: ${playerDamage} danni.` : "Il colpo d'apertura manca."}`,
      rollInfo: attackRollInfo,
    };
  }

  const enemyAttack = rollDie(20) + enemy.attackMod;
  const enemyHit = enemyAttack >= playerAc;
  const enemyDamage = enemyHit ? parseDamageFormula(enemy.damage) : 0;
  const newPlayerHp = Math.max(0, state.playerHp - enemyDamage);

  // Sconfitta del giocatore
  if (newPlayerHp <= 0) {
    const arc = themeOf(state);
    return {
      nextState: {
        ...state,
        scene: `Il colpo di ${enemy.name} ti raggiunge in pieno. La vista si annebbia e cadi in ginocchio.\n\n*${arc.quest.goal} dovrà attendere un altro eroe. Ma le leggende dicono che i più valorosi ritornano sempre.*`,
        sceneType: "defeat",
        enemy: null,
        playerHp: 0,
        turn: nextTurn,
        ending: `${enemy.name} ti ha sconfitto. La missione "${arc.quest.goal.toLowerCase()}" è fallita — per ora.`,
      },
      narration: hitEnemy
        ? `Colpisci per ${playerDamage} danni, ma ${enemy.name} ti sopraffà.`
        : `Il tuo colpo manca e ${enemy.name} ti abbatte.`,
      rollInfo: attackRollInfo,
    };
  }

  // Combattimento continua
  const enemyLine = enemyHit
    ? `${enemy.name} contrattacca (tiro ${enemyAttack} vs CA ${playerAc}) e ti infligge ${enemyDamage} danni.`
    : `${enemy.name} contrattacca ma manca (tiro ${enemyAttack} vs CA ${playerAc}).`;

  return {
    nextState: {
      ...state,
      scene: `${hitEnemy ? `Colpisci ${enemy.name} per ${playerDamage} danni!` : isFumble ? "Il tuo attacco va a vuoto clamorosamente!" : `${enemy.name} para il tuo colpo.`}\n\n${enemyLine}\n\n${enemy.name}: ${newEnemyHp}/${enemy.maxHp} pf.`,
      sceneType: "combat",
      enemy: { ...enemy, hp: newEnemyHp },
      playerHp: newPlayerHp,
      turn: nextTurn,
      choices: [
        { id: "attack", label: `Attaccare ancora ${enemy.name}`, kind: "attack" },
        { id: "flee", label: "Ritirarti", kind: "flee" },
      ],
    },
    narration: `${isCrit ? "Colpo critico! " : ""}${hitEnemy ? `${playerDamage} danni inflitti. ` : "Mancato. "}${enemyLine}`,
    rollInfo: attackRollInfo,
  };
}

function handleFlee(state: AdventureState, character: Character): TurnResult {
  const enemy = state.enemy!;
  const arc = themeOf(state);
  const playerAc = effectiveAc(character);
  const r = rollCheck(character, "dex", 12);
  const rollInfo = { formula: r.formula, results: [r.roll], total: r.total, dc: r.dc, success: r.success };

  if (r.success) {
    if (enemy.isBoss) {
      // Ritirata dal boss = missione fallita ma sopravvivi
      return {
        nextState: {
          ...state,
          scene: `Ti ritiri dallo scontro con ${enemy.name}, il cuore in gola. Sopravvivi, ma ${arc.quest.objective} resta nelle sue grinfie.\n\n*A volte vivere per combattere un altro giorno è la scelta più saggia — anche se amara.*`,
          sceneType: "defeat",
          enemy: null,
          turn: state.turn + 1,
          ending: `Ti sei ritirato di fronte a ${enemy.name}. La missione resta incompiuta, ma sei vivo.`,
        },
        narration: `Fuga riuscita (tiro ${r.total} vs CD 12), ma la missione fallisce.`,
        rollInfo,
      };
    }
    // Ritirata dal minion → torna alla fase viaggio con possibilità di riprovare
    return {
      nextState: {
        ...state,
        scene: `Ti sganci da ${enemy.name} e ritrovi il respiro. La minaccia è ancora là fuori, ma hai un'altra occasione per avvicinarti con più cautela.`,
        sceneType: "choice",
        stage: "journey",
        enemy: null,
        turn: state.turn + 1,
        flags: { ...state.flags, advantage: false, combatRole: "" },
        choices: [
          { id: "journey:check", label: journeyCheckLabel(arc, approachOf(state)), kind: "check" },
          { id: "journey:rush", label: "Affrontare di nuovo la minaccia", kind: "action" },
        ],
      },
      narration: `Fuga riuscita (tiro ${r.total} vs CD 12). Puoi riprovare l'approccio.`,
      rollInfo,
    };
  }

  // Fuga fallita → il nemico ti colpisce e resti in combattimento
  const enemyAttack = rollDie(20) + enemy.attackMod;
  const hit = enemyAttack >= playerAc;
  const damage = hit ? parseDamageFormula(enemy.damage) : 0;
  const newHp = Math.max(0, state.playerHp - damage);

  if (newHp <= 0) {
    return {
      nextState: {
        ...state,
        scene: `Cerchi di fuggire ma ${enemy.name} ti raggiunge alle spalle. Il colpo è fatale.\n\n*La tua avventura termina qui.*`,
        sceneType: "defeat",
        enemy: null,
        playerHp: 0,
        turn: state.turn + 1,
        ending: `${enemy.name} ti ha abbattuto durante la fuga.`,
      },
      narration: `Fuga fallita (tiro ${r.total} vs CD 12). ${enemy.name} ti abbatte.`,
      rollInfo,
    };
  }

  return {
    nextState: {
      ...state,
      scene: `Tenti di fuggire ma ${enemy.name} ti blocca la strada. ${hit ? `Il suo colpo ti infligge ${damage} danni.` : "Schivi il suo colpo per un soffio."} Sei costretto a combattere.\n\n${enemy.name}: ${enemy.hp}/${enemy.maxHp} pf.`,
      sceneType: "combat",
      playerHp: newHp,
      turn: state.turn + 1,
      choices: [
        { id: "attack", label: `Attaccare ${enemy.name}`, kind: "attack" },
        { id: "flee", label: "Tentare di nuovo la fuga", kind: "flee" },
      ],
    },
    narration: `Fuga fallita (tiro ${r.total} vs CD 12).${hit ? ` ${enemy.name} ti colpisce per ${damage} danni.` : ""}`,
    rollInfo,
  };
}

/* ── Etichette dinamiche ───────────────────────────────────────── */

function approachLabel(a: Approach): string {
  return a === "stealth" ? "furtivo" : a === "diplomacy" ? "astuto" : "diretto";
}

function journeyCheckLabel(arc: ThemeArc, approach: Approach): string {
  return `Tentare un'azione di ${arc.journey.check[approach].skill}`;
}

function thresholdBreachLabel(arc: ThemeArc): string {
  return `Guadagnare un vantaggio con ${arc.threshold.breach.skill}`;
}
