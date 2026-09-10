# Propozycja: rozszerzalne theming API pod sprzedaż kosmetyki

Cel: `dawikk-chessboard` ma być nośnikiem monetyzacji kosmetycznej dla aplikacji
(ChessTactics, ChessOpening, ChessMates...) — czyli musi umieć renderować motywy,
których **nie zna w czasie builda**.

---

## 1. Ograniczenia obecnego API (v0.2.5)

```js
// src/components/Square.js
const PIECES = {
  br: require('../../assets/br.png'),
  bp: require('../../assets/bp.png'),
  // ... 12 plików PNG zaszytych w paczce npm
};

const PieceImage = memo(({ pieceType }) => {
  const pieceSource = PIECES[pieceType];
  if (!pieceSource) return null;
  return <Image style={styles.pieceImage} source={pieceSource} resizeMode="contain" />;
});
```

```js
// props przyjmowane przez SmoothChessboard
boardTheme = null,      // WYŁĄCZNIE kolory: light, dark, highlighted,
                        // moveFrom, moveTo, dot, hintBorder, hintLightBg,
                        // hintDarkBg, hintGlow
textColors = null,
showCoordinates = true,
```

Co z tego wynika:

| Ograniczenie | Konsekwencja biznesowa |
|---|---|
| Zestaw figur zaszyty w `require` | nie da się sprzedać zestawu figur — najczęściej kupowanej kosmetyki szachowej |
| Motyw = 9 kolorów | katalog ograniczony do palet; brak tekstur, ramek, kształtu pól |
| Brak warstwy efektów | brak „wow" przy macie/promocji — brak powodu do zakupu |
| Brak dźwięków | pakiety dźwiękowe niemożliwe |
| Wszystko statyczne w paczce | **każdy nowy motyw = release npm + release obu aplikacji** |

Ostatni wiersz jest najdroższy: motyw sezonowy trzeba zaplanować z 2-tygodniowym
wyprzedzeniem na review sklepów, zamiast wypuścić go w dniu premiery eventu.

---

## 2. Proponowane API

### 2.1 `pieceSet` — zestawy figur

```js
<Chessboard
  fen={fen}
  boardTheme={theme}
  pieceSet={pieceSet}
/>
```

```ts
type PieceKey = 'wp'|'wn'|'wb'|'wr'|'wq'|'wk'|'bp'|'bn'|'bb'|'br'|'bq'|'bk';

interface PieceSet {
  id: string;                       // 'neo', 'wood', 'pixel'
  name: string;
  /** Źródła obrazów: require(), { uri } (zdalne), lub komponent SVG. */
  pieces: Record<PieceKey, ImageSourcePropType | React.ComponentType<{ size: number }>>;
  /** Skala względem pola (domyślnie 1). Zestawy „grube" bywają 0.92. */
  scale?: number;
  /** Cień pod figurą — część charakteru zestawu. */
  shadow?: { color: string; opacity: number; radius: number; offsetY: number } | null;
  /** Nadpisanie renderowania w całości (np. figury tekstowe / fontowe). */
  renderPiece?: (args: { piece: PieceKey; size: number; theme: BoardTheme }) => React.ReactNode;
}
```

Zmiana w `Square.js` jest niewielka — `PIECES` staje się fallbackiem:

```js
const DEFAULT_PIECE_SET = { id: 'classic', pieces: PIECES, scale: 1 };

const PieceImage = memo(({ pieceType, pieceSet, size }) => {
  const set = pieceSet || DEFAULT_PIECE_SET;
  if (set.renderPiece) return set.renderPiece({ piece: pieceType, size, theme: boardTheme });

  const source = set.pieces?.[pieceType] ?? DEFAULT_PIECE_SET.pieces[pieceType];
  if (!source) return null;
  if (typeof source === 'function') { const C = source; return <C size={size} />; }

  return (
    <Image
      style={[styles.pieceImage, set.scale && { transform: [{ scale: set.scale }] }]}
      source={source}
      resizeMode="contain"
    />
  );
});
```

`pieceSet` musi przelecieć przez `Chessboard → BoardRow → Square` i wejść do
`arePropsEqual` w `memo` (porównanie po `pieceSet.id`, nie po referencji obiektu —
inaczej cały board przerenderuje się co klatkę).

### 2.2 `boardTheme` — rozszerzenie o warstwę wizualną

Wstecznie zgodne: wszystkie nowe pola opcjonalne, brak = obecne zachowanie.

```ts
interface BoardTheme {
  // --- istniejące ---
  light: string; dark: string; highlighted: string;
  moveFrom: string; moveTo: string; dot: string;
  hintBorder: string; hintLightBg: string; hintDarkBg: string; hintGlow: string;

  // --- nowe: powierzchnia ---
  /** Tekstura pól — obraz kafelkowany zamiast płaskiego koloru. */
  lightTexture?: ImageSourcePropType;
  darkTexture?: ImageSourcePropType;
  /** Tło pod całą planszą (marmur, drewno, gradient). */
  boardBackground?: ImageSourcePropType | { colors: string[]; angle?: number };

  // --- nowe: kształt ---
  squareStyle?: {
    borderRadius?: number;          // zaokrąglone pola
    gap?: number;                   // odstęp między polami (styl „neon")
    innerShadow?: boolean;
  };
  border?: {
    width: number; color: string; radius?: number;
    /** Ramka obrazkowa (drewniana rama, złota listwa). */
    image?: ImageSourcePropType;
  };

  // --- nowe: koordynaty ---
  coordinateStyle?: {
    color?: string; fontFamily?: string; fontSize?: number;
    position?: 'inside' | 'outside';
    weight?: '400' | '600' | '800';
  };

  // --- nowe: efekty ruchu ---
  moveEffect?: {
    type: 'none' | 'fade' | 'glow' | 'trail' | 'ripple';
    color?: string;
    durationMs?: number;
  };
  /** Efekt na mat/promocję — hak, aplikacja renderuje własną warstwę. */
  celebrationOverlay?: React.ComponentType<{ event: 'checkmate' | 'promotion' | 'solved' }>;
}
```

### 2.3 `soundPack` — pakiety dźwiękowe

Biblioteka nie powinna zależeć od `expo-av`. Zamiast tego czysty hak:

```js
<Chessboard
  onMoveSound={(kind) => soundPack.play(kind)}  // 'move'|'capture'|'check'|'castle'|'promote'|'illegal'
/>
```

Aplikacja podpina swój odtwarzacz, biblioteka tylko woła. Zero nowych zależności,
a pakiety dźwiękowe stają się sprzedawalne.

### 2.4 `registerThemePack()` — motywy bez release'u aplikacji

To jest właściwy powód, dla którego warto to zrobić.

```js
import { registerThemePack, getThemePack } from 'dawikk-chessboard';

// manifest pobierany z CDN/backendu, np. /themes/halloween-2026.json
await registerThemePack({
  id: 'halloween-2026',
  name: 'Halloween 2026',
  version: 3,
  board: {
    light: '#3A2A4A', dark: '#1B1024',
    lightTexture: { uri: 'https://cdn.../hw-light.webp' },
    squareStyle: { borderRadius: 4 },
    moveEffect: { type: 'glow', color: '#FF6600' },
  },
  pieceSet: {
    id: 'halloween-2026',
    pieces: {
      wp: { uri: 'https://cdn.../hw/wp.webp' },
      // ... 12 URI
    },
    scale: 0.96,
  },
  sounds: { move: 'https://cdn.../hw/move.mp3' },
});
```

Wymagania implementacyjne:
- **walidacja manifestu** przed użyciem (12 kluczy figur, dozwolone hosty, limit
  rozmiaru) — manifest przychodzi z sieci, więc traktujemy go jak dane, nie kod;
  żadnego `eval`, żadnych funkcji w JSON,
- **prefetch + cache** (`Image.prefetch` / `expo-file-system`) z ekranem
  „pobieranie motywu 3/12", żeby plansza nigdy nie mignęła bez figur,
- **fallback**: brak zasobu → domyślny zestaw, nigdy pusty board,
- **wersjonowanie** (`version`) do inwalidacji cache.

### 2.5 Nowe eksporty

```js
export { registerThemePack, getThemePack, listThemePacks, clearThemeCache };
export { DEFAULT_PIECE_SET, PieceSets };  // wbudowane: classic (obecny), plus 1-2 darmowe
export type { BoardTheme, PieceSet, ThemePack };
```

---

## 3. Wpływ na wydajność

Plansza jest mocno zmemoizowana (`Square` ma ręczne `arePropsEqual`, jest cache
strzałek i pól). Zasady, żeby tego nie zepsuć:

1. `pieceSet` i `boardTheme` porównywać po `id` / stabilnej referencji — obiekty
   motywu tworzyć **raz** (`useMemo` w aplikacji, nie inline w JSX).
2. Zdalne obrazy: wyłącznie `.webp`, docelowo ≤64 px @3x na figurę
   (12 plików × ~6 KB = ~72 KB na zestaw).
3. `moveEffect: 'trail' | 'ripple'` — tylko `useNativeDriver: true`; przy
   `type: 'none'` nie montować warstwy animacji w ogóle.
4. Tekstury: jedna instancja `ImageBackground` na całą planszę zamiast 64 —
   kafelkowanie przez `resizeMode="repeat"`, nie przez 64 komponenty.

---

## 4. Wstecznia zgodność

Wszystko nowe jest opcjonalne:

- brak `pieceSet` → `DEFAULT_PIECE_SET` (obecne PNG),
- `boardTheme` bez nowych pól → identyczny render jak dziś,
- brak `onMoveSound` → cisza, jak dziś.

Docelowa wersja: **0.3.0** (minor — nowe API, brak breaking change).

---

## 5. Kolejność prac

1. `pieceSet` + przekazanie przez `Square` + `arePropsEqual` po `id` → **od razu
   sprzedawalne zestawy figur**.
2. `boardTheme.squareStyle` + `border` + `coordinateStyle` → różnorodność bez
   nowych assetów.
3. `lightTexture` / `darkTexture` / `boardBackground` → motywy premium.
4. `onMoveSound` → pakiety dźwiękowe.
5. `moveEffect` + `celebrationOverlay` → warstwa „wow".
6. `registerThemePack` + cache + walidacja → motywy zdalne, sezonowe eventy
   i Battle Pass bez release'u.

Punkty 1–3 wystarczą, żeby uruchomić sklep kosmetyczny; punkt 6 zamienia go
w kanał ciągły.
