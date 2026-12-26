// The shape of the things that are passed around, for whoever reads the code and for the editor, which shows it as you
// type. Nothing here runs. In a function: /** @param {import('./types.js').Foe} e */
// Only what other files use is listed. Letters that seem too short: x, z are the floor in metres, yaw is a direction in
// radians, r a radius, h a height, and a number that runs down to zero in seconds is a countdown.

/**
 * Somebody foes can go for: the hero at this screen (class Player in player.js), or in co-op a friend's
 * stand-in (class Friend in net/coop/friend.js, with remote set). Hurt one with hurtHero(hero, …), whichever it is.
 * @typedef {object} Hero
 * @property {number} x
 * @property {number} z
 * @property {number} vx speed along x; foes aim ahead with it
 * @property {number} vz
 * @property {number} yaw where they look
 * @property {number} r
 * @property {number} gy height of the floor under them
 * @property {number} hp
 * @property {number} maxHp
 * @property {number} lumen what casting costs
 * @property {number} maxLumen
 * @property {{left: number, wait: number}} charges Specials that are ready, and seconds until the next (combat/charges.js)
 * @property {{left: number, wait: number}} calls the same for the dead a Necromancer can call; everybody else has none
 * @property {number} nova 0 to 100; at 100 the nova is ready
 * @property {number} wicks lives left
 * @property {boolean} dead
 * @property {number} inv countdown: nothing can hurt them
 * @property {number} barrier blows it still swallows
 * @property {boolean} guard holds a shield up
 * @property {string} hid id in HEROES
 * @property {object} hero the entry in HEROES
 * @property {object} moves what their buttons do, from their own weapon
 * @property {Spare|null} spare what is in their second hand (spare/hand.js)
 * @property {Stats} st everything gifts have changed, added up by recalc()
 * @property {Boon[]} boons
 * @property {object[]} sparks
 * @property {string[]} steps
 * @property {string|null} path the Calling they chose
 * @property {Foe|null} captor the foe that holds them (foes/seize.js)
 * @property {number} [sparedUntil] G.time until which no foe takes them again
 * @property {Record<string, {t: number, d: number}>} aff afflictions: time left, and how long in all
 * @property {Foe|null} marked the foe their thralls go for first
 * @property {Foe|null} aimed the foe aim assist has turned the move under way to (combat/aiming.js)
 * @property {number} tr the gauge of their own trick, up to trMax
 * @property {number} trMax
 * @property {Function[]} onHit called for every blow that lands: (foe, damage, src, options, backstab, crit)
 * @property {Function[]} onCrit (foe, damage, src, options)
 * @property {{id: string, t: number, beat: number}|null} emote what they are acting out (emotes.js), and for how long
 * @property {{id: string, at: number}|null} emoji the picture over their head, and since when (G.real)
 * @property {object} rig the model
 * @property {boolean} [remote] a friend: their own game decides what becomes of them
 */

/**
 * What a hero has from the One-Armed Saint: a weapon that breaks, or something to wear.
 * @typedef {object} Spare
 * @property {string} id in SPARES (spare/spares.js)
 * @property {object} def its entry there
 * @property {number} left blows that are still in it; for something that burns, seconds of fuel
 * @property {number} hull what it still takes in place of the hero's life; 0 for a weapon
 * @property {boolean} out in their hands now, in place of their own weapon
 * @property {number} [flight] how far a jump of the engine has come, 0 to 1
 * @property {number} [land] seconds until it has got up from its last jump
 * @property {number} [don] how far an engine has closed round them, 0 to 1
 * @property {number} [jolt] seconds that they still feel the last blow on the hull
 * @property {{s: number, k: number}} [recoil] the shoulder that fired last, and how much of the kick is left
 */

/**
 * Numbers that gifts add to. All start in S0() in player.js; most are shares, so 0.2 is 20% more.
 * @typedef {Record<string, number>} Stats
 */

/**
 * A gift of a star in somebody's hands.
 * @typedef {object} Boon
 * @property {string} id in BOONS
 * @property {number} rar RARITY
 * @property {number} lvl
 */

/**
 * What makes one kind of foe different from another: an entry in DEF. ai is a generator. It runs from yield to
 * yield, once a frame, so that "wind up, strike, step back" can be written down in that order.
 * @typedef {object} FoeDef
 * @property {string} name
 * @property {string} [realm] where it lives: wood, brass or abyss
 * @property {number} hp
 * @property {number} dmg
 * @property {number} sp walking speed
 * @property {number} [armor]
 * @property {number} [rank] 1 common to 3 rare: how often it comes and how many share a wave (RANK in rules.js).
 *   Without a rank it is never part of a wave
 * @property {number} [heads] comes only for this many heroes or more, in the place of another foe
 * @property {number} [grip] metres in front of it where it holds a hero it has seized; 0 is inside it
 * @property {number} [from] first room of a realm it may stand in
 * @property {number} [cost] what it takes from a wave's budget
 * @property {string} [hall] of a second form: what the hall turns into (TURNS in world/turns.js)
 * @property {string} [trick] what it can also do when foes are sharper (sharp() in rules.js), as the Ledger tells it. Its
 *   ai asks tricky(e)
 * @property {number} [mass] 1 is a person; heavier ones are pushed less
 * @property {number} [r]
 * @property {number} [h]
 * @property {number} [soul] the colour it leaves, 0xrrggbb
 * @property {string} [model] in FOES, if it is not the foe's own id
 * @property {[string, number]} [aff] affliction its blows leave, and for how long
 * @property {boolean} [boss]
 * @property {boolean} [mini] a guardian halfway through a realm
 * @property {boolean} [fixed] never moves
 * @property {boolean} [cover] only there to stand behind: aim assist never turns to it
 * @property {boolean} [fly]
 * @property {boolean} [free] walks through walls and off edges
 * @property {(e: Foe) => Generator} ai
 * @property {(rig: object, e: Foe, dt: number) => void} pose
 * @property {(e: Foe) => void} [init] right after it was made
 * @property {(e: Foe, dt: number) => void} [tick] every frame, also while it is stunned
 */

/**
 * One foe in the world, made by spawnFoe().
 * @typedef {object} Foe
 * @property {number} uid
 * @property {string} id in DEF
 * @property {FoeDef} def
 * @property {Hero} target whom it is dealing with. Use this in all it does, never G.player
 * @property {number} x
 * @property {number} z
 * @property {number} yaw
 * @property {number} r
 * @property {number} h
 * @property {number} gy height of the floor under it
 * @property {number} hp
 * @property {number} maxHp
 * @property {number} armor has to be worn down before life
 * @property {number} shield blows it still softens
 * @property {boolean} guard stops blows from the front
 * @property {boolean} dead
 * @property {boolean} ghost still appearing: nothing touches it
 * @property {boolean} elite wears a crown
 * @property {boolean} sharp knows its trick; ask with tricky() in foes/attacks.js
 * @property {object} [crown] its entry in AFFIX
 * @property {boolean} boss
 * @property {boolean} mini
 * @property {number} [minion] uid of whoever called it
 * @property {boolean} [boards] it came for the ferry, not for a hero (combat/ward.js)
 * @property {number} [oil] what it gives the lamp of a Vigil when it falls (run/watch.js)
 * @property {number} dt seconds of its own time that passed in this frame; slowed by cold. Count with this in ai
 * @property {number} mvx where it wants to go; set by move()
 * @property {number} mvz
 * @property {number} kx where it is being thrown
 * @property {number} kz
 * @property {number} stun countdown, like stagger, freeze, inv, mark, vuln, snare and dazzle
 * @property {number} stagger
 * @property {number} poise how long it keeps its feet after that, from the difficulty (combat/poise.js)
 * @property {number} steady countdown of it
 * @property {boolean} firm its own blow is on the way: an Attack does not stop it, a skill does
 * @property {boolean} unbowed nobody stuns, staggers or freezes it: a boss or guardian in co-op
 * @property {number} freeze
 * @property {number} chill how cold it is
 * @property {number} burn how much it burns
 * @property {Generator|null} gen its plan under way
 * @property {string|null} pn its pose; set by go()
 * @property {boolean} tok holds one of the few permits to attack, so that not all strike at once; see token()
 * @property {object} rig the model
 * @property {Hero|null} [captive] the hero it holds; set by take() and drop() in foes/seize.js
 * @property {number} [holdUntil] G.time at which it lets go by itself
 * @property {number} [restUntil] G.time until which it takes nobody
 * @property {boolean} [mine] the hero of this screen has wounded it
 * @property {boolean} [net] lives in a friend's game: show it, decide nothing about it
 */

/**
 * One of the dead who walk with the Necromancer, made by raiseThrall(). Not a foe's minion: it belongs to a hero.
 * @typedef {object} Thrall
 * @property {number} uid
 * @property {string} kind in THRALL
 * @property {object} def its entry there
 * @property {Hero} owner
 * @property {number} x
 * @property {number} z
 * @property {number} yaw
 * @property {number} r
 * @property {string} phase what it is doing: rise, go, wind, leap or fall
 * @property {number} phaseAge seconds it has been doing it, in its own time
 * @property {number} wax countdown: how long its candle still burns
 * @property {number} fullWax how long it burnt when it was new
 * @property {number} restTime countdown until it may strike again
 * @property {number} swiftTime countdown: it hurries
 * @property {number} wildTime countdown: it hurries, and strikes harder
 * @property {boolean} risen it has got up a second time already
 * @property {number} tiredTime countdown until it can be sent again
 * @property {number} strikeTime countdown: its arm is still out from the last blow
 * @property {number} fed how often it has grown
 * @property {boolean} extra on top of the usual number
 * @property {boolean} guest the same, called by a death
 * @property {Foe|null} quarry whom it is after
 * @property {object|null} leap from where to where, and what happens there
 * @property {object} rig the model
 */

/**
 * One blow on its way to a foe, as damage.js wants it.
 * @typedef {object} Blow
 * @property {Foe} foe
 * @property {Hero} hero
 * @property {Stats} st
 * @property {string} src attack, special, cast, dash, nova, or a second effect such as dot or arc
 * @property {boolean} proc a second effect: gains nothing from how the hero stands
 * @property {HitOptions} o
 * @property {Run|null} run
 * @property {number} ang its direction
 * @property {number} away how far the hero is from what was struck
 * @property {boolean} backstab
 */

/**
 * The last argument of damageEnemy(), hitArc(), hitCircle() and hitLine(). All of it may be left out.
 * @typedef {object} HitOptions
 * @property {number[]} [c] colour
 * @property {number} [kb] how hard it pushes; 5 if left out
 * @property {number} [stag] how long it staggers
 * @property {number} [crit] added to the chance of a critical blow
 * @property {boolean} [heavy]
 * @property {boolean} [om] a held, stronger move
 * @property {boolean} [soft] no shaking
 * @property {boolean} [noProc] sets off no gifts
 * @property {boolean} [unblock] goes through a guard
 * @property {string} [snd]
 * @property {number} [ox] where it comes from, if not from the hero
 * @property {number} [oz]
 */

/**
 * A run under way: G.run, made by newRun(). It is saved, so a field keeps its name.
 * @typedef {object} Run
 * @property {string} diff in DIFF
 * @property {number} realm 0 to 2
 * @property {number} room 0 to 7
 * @property {string} type ROOM_TYPE
 * @property {string} state ROOM_STATE
 * @property {string} [mode] GAME_MODE; the first two modes are told apart by rush
 * @property {object} [rush] the climb: how many floors and which bosses
 * @property {number} gold
 * @property {number} lvl
 * @property {number} xp
 * @property {number[]} owed Wicks whose choice is still to be made (MILE in growth.js)
 * @property {object|null} due the gift this place owes, until its chest has landed
 * @property {object|null} taking the gift being chosen from right now
 * @property {object[]} carry gifts left behind when the others went on
 * @property {{ id: string, left: number }[]} dooms what lies on the hero, and for how many more won fights (saint/dooms.js)
 * @property {number} streak foes felled in a row
 * @property {number} downs how often the hero fell and could still be raised by a friend
 * @property {number} assists foes the hero wounded and a friend felled
 * @property {number} hpScale
 * @property {number} foeDmg
 * @property {number} haste
 * @property {number} dmgScale
 * @property {number} healScale
 * @property {boolean} roomHurt
 * @property {number} rerolls
 * @property {object} [omenD] the omen over this place
 * @property {object[]|null} [roads] the two roads of a place that has them (run/two-roads.js)
 * @property {boolean} [court] and whether its last wave has come
 * @property {number} [watch] of a Vigil: which one it is, from 1
 * @property {number} [leg] of a voyage: which stretch, from 1; the star is the last
 * @property {number[]} [hull] of the ferry: port, starboard and keel, from 1 down to 0
 * @property {object} [chart] of a voyage: the courses and the star (drawChart in run/ferry-sums.js)
 * @property {number} [soil] and the realm its lamp stands in, 0 to 2
 * @property {number} [ground] and the seed of the place, the same all night
 * @property {object} [lamp] and its lamp (run/watch.js)
 * @property {string[][]} themes the halls of each realm, in the order they come
 * @property {boolean} [restless] the boss behind the last door gets up again (run/restless.js)
 * @property {string[]} [lairs] who waits at the end of each realm (run/lairs.js)
 */

export {};
