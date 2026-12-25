# Relit: a second form for every boss

The design of all eighteen. **Built:** Harrow, Halvard, Orrhal, Vesper, Vharok, Vael, Morchel, Quillon, Holm, Groth, Brannock, Ormgrath, Ewald, Ossuar and Ysmere, with trigger A, Restless. Hesk, Cinder and Rime, and Ygrith are not in the game yet. How it works in the game is in section 7a of `DESIGN.md`.

## The idea

Every boss drowned with a little of the Sun's light in them. Most of the time it goes out with them. Sometimes the blow that should end them strikes a spark instead, and they are **Relit**: they get up as what the light always was underneath.

### Not the same as today's half-life change

At about half life every boss already roars, glows and gains a few attacks. Vharok and Orrhal do it twice. That stays. In this document:

| Name | When | What changes |
|---|---|---|
| **Temper** (exists) | in the middle of the life bar | same body, a glow, more attacks |
| **Relit** (new) | the life bar is *empty* | another body, another name, a new life bar, a new rule |

The Vow of Kings used to say "Bosses start in their second phase". It now says "Bosses start in a temper", so that nobody expects this.

### What every second form shares

| | |
|---|---|
| **Moment** | The last blow lands, the music stops, the boss falls, one breath of silence. Then a light inside it, and it gets up. 4 to 5 seconds, can be skipped |
| **Life** | A new bar, 60% of the first one |
| **Harder** | 15% more damage, shorter pauses between attacks, 4 or 5 new attacks and 2 old ones in a stronger version |
| **Fair** | Every attack is still drawn on the floor first. Every form has one clear opening. The floor is cleared and the hero is safe while it gets up |
| **Mercy** | The hero's lantern catches the same spark: a quarter of the missing life comes back |
| **The hall** | It turns with the boss: another light, the same walls (`TURNS` in `src/world/turns.js`). Built: `fire`, `names`, `flood`, `vigil`, `molten`, `void`, `opened`, `paper`, `gale`, `eaten`, `steam`, `gala`, `pipes`, `uprooted`, `spawning`; a new form may use one of them or bring its own |
| **Music** | One piece for each realm, already written for all six forms of it |
| **One new rule** | Each form changes *one* thing about how the fight works, not just the numbers |
| **Pay** | Only when the second form falls: the usual reward, one Starshard more, and a second trophy in the Ledger |

## The Sunken Wood

### Vesper → Vesper, the Unanswered
- **Look:** the veil and the stone skin fall off. Below is a thin black body with hair that rises as if under water. The candle wheel is broken up: each of her six hands holds one candle, as long as a sword.
- **The turn:** she kept her distance and made patterns. Now she comes to you.
- **New rule:** the candles light up one after another, and that is the order in which the arms will strike.
- **Attacks:** *Six Vespers* (six cuts in candle order) · *Wheel* (thrown, rolls round the rim and back) · *Vigil* (the hall goes dark, only the ring under one candle is safe) · *Snuffed* (steps out of the dark behind you, one candle shows where)
- **Opening:** after the sixth cut all six blades are stuck in the floor.

### Ewald → Ewald, Who Lost Count
- **Look:** the tall mitre splits like a tuning fork. Organ pipes break out of his back and spread like ribs, and two more arms conduct behind him.
- **The turn:** everything he did was in time. Now the time changes.
- **New rule:** a ring on the floor beats the tempo. It speeds up and slows down, and his blows go with it.
- **Attacks:** *Rubato* (a chain that starts slow and ends fast) · *Fermata* (his shots stop in the air, hang there, then all go on) · *Full Organ* (jets from the pipes in lanes) · *Da Capo* (his last three strokes again, backwards)
- **Opening:** the closing chord. He holds it with all arms up.

### Groth → Groth, the Hill That Walks
- **Look:** the forest slides off his back. He stands up on his hind legs, twice as tall, with a second mouth across the belly.
- **The turn:** a hill that jumped becomes a giant that walks.
- **New rule:** he eats what is in the hall. Every sporecap he swallows gives him life, so kill them first.
- **Attacks:** *Uproot* (swings a tree from his own back in half circles) · *Second Mouth* (a pull from the front, safe at his back) · *Rain of Toads* (small ones fall on marked spots) · *Belly Down* (falls flat; a long shadow first)
- **Opening:** after Belly Down he needs his arms to get up.

### Morchel → Morchel, the Exhumed
- **Look:** the shell with the gravestones splits, and something pale and long climbs out of it: thin legs, four blades, wet wings. The empty shell stays standing in the hall.
- **The turn:** the heavy digger becomes light and quick.
- **New rule:** its holes stay open. It goes into one and comes out of another; soil trembles at the right one.
- **Attacks:** *Four Spades* (crossed cuts, two and two) · *Hole to Hole* (three charges through the floor) · *Exhume* (husks climb out of the graves) · *Back Inside* (hides in the shell and rolls it at you)
- **Opening:** break the shell while it is inside, and it lies on its back.

### Hesk → Hesk, the Hunted
- **Look:** the horse falls and does not get up. What tears loose from it runs on all fours: ribs, a split stag's skull, antlers grown over the whole back.
- **The turn:** he liked it when you ran. Now nobody has a spear, only teeth.
- **New rule:** mist covers the hall. You see his eyes and the grass he bends.
- **Attacks:** *Circling* (runs round you in the mist, then one leap) · *Gore* (antlers low, a charge that turns once) · *Shake* (throws antler points outward) · *Moonlit* (the mist opens and he charges four times)
- **Opening:** when Gore ends at the rim, the antlers are caught in the thorns.

### Harrow → Harrow, the King Who Burned
- **Look:** the wicker is gone. What is left is a black, narrow cage with one ember in it, a crown of coal, and ash trailing off the shoulders.
- **The turn:** the slowest boss becomes one of the fastest.
- **New rule:** where he has been, his shape in ash stays behind for a moment and then bursts.
- **Attacks:** *Cinder Step* (three dashes, three shapes) · *Reap the Ash* (one wide cut that sets off every shape) · *Last Heat* (the cage opens and draws the air in, then a ring of fire) · *Crown Down* (throws the crown, it comes back)
- **Opening:** during Last Heat the ember is bare and takes more damage.

## The Brass Necropolis

### Ossuar → Ossuar, Out of His Grave
- **Look:** he climbs out. Below the ribs there were never any legs, so he walks on his four hands with the spine curled over him like a scorpion's tail, a chisel at the end.
- **The turn:** he was stuck at the rim. Now he is in the hall with you.
- **New rule:** he puts up gravestones. They stop his blows as well as yours, and three blows break them.
- **Attacks:** *Chisel* (the tail stabs, three times) · *Four Hands* (walks over you, each hand a shadow) · *A Row for You* (stones rise in a line, then fall like dominoes) · *Epitaph* (writes on one stone; stand behind it or be hit)
- **Opening:** the chisel sticks when it hits a gravestone.

### Halvard → Halvard, by Name
- **Look:** the stone shield breaks and his name was on the inside. The armour falls away. A figure of pale letters stands in it, with the greatsword in both hands and twice as long.
- **The turn:** the most careful boss gives up defence.
- **New rule:** he answers. When he holds the blade upright, a blow against him is given back. Wait, and he has to strike first.
- **Attacks:** *Answer* (the stance and its counter) · *Ten Thousand* (a fan of thrusts made of names) · *Signature* (three great strokes that stay on the floor, then cut again) · *Salute* (a bow, then the fastest blow in the game, always the same length of bow)
- **Opening:** let the Answer run out. He is off balance.

### Vharok → Vharok, the Open Furnace
- **Look:** the wings burn off and the scales melt. A dragon's skeleton of glowing iron is left, molten metal running between the bones, and the chest is an open furnace door.
- **The turn:** he flew. Now he crawls, and the floor is his.
- **New rule:** the iron he drips cools into plates. Hot ones burn, cold ones are good to stand on when the floor floods.
- **Attacks:** *Pour* (a river of iron across the hall) · *Hammer Tail* (breaks the cooled plates) · *Stoke* (sucks in air, then a cone) · *Flood the Moulds* (the whole floor glows except the cold plates)
- **Opening:** after Stoke the furnace door stands open.

### Brannock → Brannock, Off the Clock
- **Look:** the boiler bursts and folds open like iron petals. The man in it was mostly pipes. He walks on four pistons, with the furnace burning behind his ribs.
- **The turn:** heat was his weakness. Now nothing cools him.
- **New rule:** a gauge on his back fills up. Strike one of his two valves to let it off, or he blows.
- **Attacks:** *Four Pistons* (stamps in a pattern of four) · *Whistle* (a ring of steam, then a second one from outside in) · *Loose Parts* (throws his own gears; they roll on) · *Bursting* (the gauge is full: get away)
- **Opening:** when both valves have been struck, he sinks to his knees in steam.

### Cinder & Rime → Noon
- **Look:** when the second twin falls, the first gets up and takes them by the hand. One dancer, half fire and half ice, four arms, and the hands of the clock for blades.
- **The turn:** two in a pair become one with twice the arms.
- **New rule:** the floor is a clock face, one half hot and one half cold. At every stroke the halves turn.
- **Attacks:** *Quarter Past* (cuts at the four quarters) · *Hands Meet* (two blades close like scissors; stand between the hours) · *Thaw* (ice pillars that the hot half melts into steam) · *Twelve* (twelve beats, twelve wedges, one is left out)
- **Opening:** after Twelve the clock has run down.

### Quillon → Quillon, the Last Page
- **Look:** the book closes on him and opens again. What comes out is a great bird of wet ink with pages for wings and his white mask far too small on it.
- **The turn:** he wrote on the floor. Now he writes about you.
- **New rule:** ink runs along the way you walked, a few seconds behind you. Do not cross your own path.
- **Attacks:** *Turn the Page* (a wing sweeps one half of the hall) · *Blot* (falls as a drop, comes up somewhere else) · *Quote* (a shadow of ink walks your last steps, striking) · *The End* (lines fill the page from the top; the last one has a gap)
- **Opening:** Blot leaves the mask lying on the floor. Hit it.

## The Tidal Abyss

### Ormgrath → Ormgrath, the Bare Coil
- **Look:** she sheds her skin. The new one is pale and clear, and the ballroom's lamps shine inside the ribs. The fins stand open like fans.
- **The turn:** she held the court up. Now she lets it go.
- **New rule:** the rim of the floor sinks piece by piece. Water there slows you, and she moves faster in it.
- **Attacks:** *Constrict* (a closing ring with one gap) · *Chandelier* (the lamps fall from her ribs) · *Skin* (the shed skin whips through the hall) · *Last Dance* (a figure of eight, her whole body burning)
- **Opening:** her head lies on the floor after she breaks a piece of it.

### Ysmere → Ysmere and Partner
- **Look:** the mask falls and there is only light behind it. The dress opens into a wide gown of coral and jellyfish, and out of it steps a partner made of the same coral.
- **The turn:** she stole your life to go on. Now she has somebody to dance with and no longer heals.
- **New rule:** the partner always stands opposite her and does the same, in mirror image. Both hurt, only she can be hurt.
- **Attacks:** *Pas de Deux* (both cross the hall through the middle) · *Lift* (one throws the other) · *Promenade* (they circle, blades out, coming closer) · *Curtain* (the gown sweeps the floor; safe close to her)
- **Opening:** when they take a bow, both stand still.

### Ygrith → Ygrith, Without the Mercy
- **Look:** the ship breaks off her and sinks. She pulls herself onto the deck, smaller than anybody thought, soft and white, with one enormous eye.
- **The turn:** the giant at the rail is suddenly in reach.
- **New rule:** two hundred voices come out of her as lights. They drift toward her and give her a shield, unless you stand in their way.
- **Attacks:** *Mast* (a broken mast as a spear) · *Eight Ways* (all arms outward, wedges between them) · *Choir of the Mercy* (rings of sound, each with a gap) · *Pull Under* (the deck around her becomes water)
- **Opening:** the eye closes last. After Eight Ways it stays open.

### Captain Holm → Holm and the Mercy
- **Look:** the ship takes him back. Hull ribs grow out of his shoulders, a sail hangs from him like a cloak, and there is an anchor in each hand.
- **The turn:** he defended a deck. Now he *is* one.
- **New rule:** the floor leans. A bell rings, and everything slides slowly to one side: you, barrels, and his anchors.
- **Attacks:** *Both Anchors* (one left, one right, then together) · *Heel* (the floor leans hard and barrels roll) · *All Hands* (a row of drowned sailors strikes when he does) · *Ram* (the bow breaks through the floor in a line)
- **Opening:** when both anchors are out, he has nothing in his hands.

### Orrhal → Orrhal, the Tide Itself
- **Look:** the Sun tears loose from his ribs and floats over the hall. Without it there is no king, only his crown and trident in a tall figure made of black water.
- **The turn:** he hid the light. Now it is on your side.
- **New rule:** outside the Sun's light the water drains your life. The Sun moves, and he follows it.
- **Attacks:** *High Tide* (walls of water with a gap where the light is) · *Undertow* (the floor pulls away from the Sun) · *Drown It Again* (he reaches for the Sun; strike the hand) · *Every Star* (the drowned stars rain down and stay as small safe lights)
- **Opening:** when the hand is struck, the Sun burns him and he turns solid.

### Vael → Vael, the Star That Went Out
- **Look:** they fall into themselves. A black disc is left with a thin white edge, the skull in the middle, six long arms in orbit round it.
- **The turn:** Vael pulled you in. Now it changes sides.
- **New rule:** the pull turns round on a beat, in and out. Shots bend with it, yours too.
- **Attacks:** *Orbit* (six arms sweep at three distances) · *Horizon* (only the inside of the ring is safe) · *Debris* (rocks fall and stay) · *Nova* (get behind a rock from Debris)
- **Opening:** after Nova the disc is a small, ordinary star for a few seconds.

## What makes it happen

The boss's *body* and the *trigger* are separate things in the code, so the trigger can be changed later without touching a boss.

### A. Restless (chosen, and built)
A boss you have beaten before may be **Restless**. The door to its hall says so, and embers glow in it from the start.

| | Easy | Medium | Hard | Hell |
|---|---|---|---|---|
| Chance | never | 25% | 45% | 70% |

- For: never on a first meeting, never a surprise, different from run to run. The door shows it as it already shows omens.
- Against: it is luck.

### B. Your choice
The boss is beaten and the reward is safe. A last ember stays on the floor for a few seconds. **Hold your lantern to it** and the boss is Relit; walk away and nothing happens. In co-op everybody has to agree.
- For: nobody has to do it, and it suits a Lampwright. Works from the first boss on.
- Against: many will always say no, or always yes. No shock when it gets up.

### C. Earned
Beat the boss **without being hit, or fast**. The game already measures both for the chamber's grade.
- For: only strong players meet it, and it feels like respect from the boss.
- Against: most players would never see eighteen new bodies. Playing well makes the run harder.

### D. A secret for each boss
Every boss has a condition nobody tells you, with a hint in the Ledger. For example: put out all of Vesper's candles; let Halvard finish his salute; let Harrow burn a husk; beat the twins within ten seconds of each other.
- For: the most like a soulslike, and something to talk about.
- Against: eighteen extra rules to build and test, and people will look them up.

### On top of any of them
A second rank for the **Vow of Kings**: every boss is Relit. For those who want it always, paid in Ash as vows are. In the Spire the chosen trigger works too, and No Roof makes every boss Relit from floor 10 on.

## Building it

- A second form is a **boss of its own** in the registry, with its own model, poses and attacks. Co-op then shows it to friends without new code for each one, and the host decides whether it comes.
- The last blow is caught in `killEnemy()`, where a foe may already refuse to die (`onLethal`).
- Models are built during the entrance, so nothing stutters when the boss gets up.
- The limits stay: 44 bones, 11,000 to 29,000 triangles, portraits in both picture packs.
- Dice for the trigger are thrown apart from the run's own, so rooms, foes and rewards stay as they are.
- Order: the rule, the trigger and **three bosses first** (Harrow, Halvard, Orrhal: one for each realm), play them, then the other fifteen.
