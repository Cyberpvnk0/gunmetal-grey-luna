// Class-specific Path-of-Exile-style build cards (105 Gunner, 105 Mage, 105 Weaver = 315 unique cards).
// Every card belongs strictly to one class, declares weapon/ability/build prerequisites when needed,
// and applies real mechanical modifiers through applyClassCardStats() and combat hooks.
import {roleOf} from './ascent-data.js'
import {runGear as gear} from './melee.js'

const c=(role,id,name,desc,icon,rarity,max,eff,req=null)=>({id,role,name,desc,icon,rarity,max,eff,req})

const GUNNER=[
  // --- COMMON (28): Ballistic foundations, handling, tactical economy & weapon tuning ---
  c('Gunner','g_muzzle_vel','High-Velocity Loads','+22% projectile speed and +10% ballistic damage.','speed','common',4,{projSpeed:.22,dmg:.10}),
  c('Gunner','g_match_grade','Match-Grade Rifling','Tighten shot spread by 16% and +6% critical chance.','crit','common',4,{precision:-.16,crit:.06}),
  c('Gunner','g_hair_trigger','Hair-Trigger Sear','+11% fire rate and faster trigger reset.','rate','common',5,{rate:.11,handling:-.08}),
  c('Gunner','g_speed_loader','Speed-Loader Rig','+18% reload speed across all firearms.','reload','common',5,{reload:.18}),
  c('Gunner','g_drum_mag','Extended Drum','+20% magazine capacity, rounded up.','mag','common',5,{mag:.20}),
  c('Gunner','g_fmj_core','Full Metal Jacket','+12% penetration chance and +20% damage vs armor plating.','damage','common',4,{pierce:.12,armorShred:.20}),
  c('Gunner','g_hollow_tip','Hollow-Point Rounds','+16% damage against unplated targets.','bleed','common',4,{unplatedDmg:.16}),
  c('Gunner','g_tac_belt','Tactical Ammo Belt','+35% reserve ammo pickup yield and +20% starting reserve.','mag','common',3,{ammoYield:.35,reserveBonus:.20}),
  c('Gunner','g_cqb_reflex','CQB Reflex Sight','+15% damage to enemies within 5m.','slide','common',4,{pointBlank:.15}),
  c('Gunner','g_ballistic_opt','Ballistic Optics','+16% damage to enemies beyond 9m.','crit','common',4,{longshot:.16}),
  c('Gunner','g_quick_holster','Quick-Draw Holster','Swapping weapons grants +18% damage for 2.5s.','speed','common',3,{swapSurge:.18}),
  c('Gunner','g_slide_mag','Tactical Slide-Feed','Sliding reloads 25% of your active magazine.','slide','common',3,{slideReload:.25}),
  c('Gunner','g_focus_lens','Focus Calibration','+18% Focus duration and +12% Focus regen rate.','focus','common',4,{focus:.18,focusRegen:.12}),
  c('Gunner','g_kevlar_weave','Kevlar Plate Weave','+10 max HP and 5% flat damage reduction.','armor','common',5,{maxHp:10,armor:.05}),
  c('Gunner','g_combat_stim','Field Med-Injector','Stims heal +14 extra HP and grant +12% speed for 4s.','heal','common',3,{stimHeal:14,stimHaste:.12}),
  c('Gunner','g_brass_catcher','Brass Recovery','12% chance on shot to keep the round in the chamber.','mag','common',4,{clipRefund:.12}),
  c('Gunner','g_tracer_mark','Tracer Rounds','Hits mark enemies to take +10% damage from all sources for 4s.','crit','common',3,{vulnMark:.10}),
  c('Gunner','g_stagger_slug','Concussive Load','Shots push back non-boss enemies and slow them 15% for 1s.','blast','common',3,{knockback:.35,slowHit:.15}),
  c('Gunner','g_headhunter','Deadshot Calibration','+22% critical hit damage multiplier.','crit','common',4,{critMult:.22}),
  c('Gunner','g_adrenaline','Combat Adrenaline','Kills grant +12% movement speed and +8% fire rate for 2.5s.','speed','common',3,{killHaste:.12,killRate:.08}),
  c('Gunner','g_cold_barrel','Cold-Bore Shot','The first shot of a full magazine deals +35% damage.','damage','common',3,{firstShotBonus:.35}),
  c('Gunner','g_close_bolt','Closed-Bolt Lock','+14% damage while standing still or slow-aiming.','crit','common',3,{steadyDmg:.14}),
  c('Gunner','g_sprint_fire','Run-and-Gun Sling','+14% damage and tighter spread while sprinting.','rush','common',3,{rush:.14,precision:-.08}),
  c('Gunner','g_scav_plate','Salvaged Plating','Every 5th firearm kill restores 4 armor.','armor','common',3,{killArmor:4}),
  c('Gunner','g_focus_siphon','Kill-Time Siphon','Firearm takedowns restore +6% Focus meter.','focus','common',4,{refund:.06}),
  c('Gunner','g_execute_round','Coup de Grace','+25% damage to targets below 30% HP.','fury','common',3,{executeBonus:.25}),
  c('Gunner','g_choke_tube','Tightened Choke','Shotguns gain -28% pellet spread and +18% range.','crit','common',3,{shotgunChoke:.28,projRange:.18},'shotgun'),
  c('Gunner','g_pistol_snap','Sidearm Mastery','Pistols gain +20% fire rate and +18% critical chance.','rate','common',3,{rate:.20,crit:.18},'pistol'),

  // --- UNCOMMON (26): Elemental ammo, ricochets, piercing, tactical triggers ---
  c('Gunner','g_pierce_bolt','Tungsten Sabot','Projectiles pierce +1 additional enemy per stack.','split','uncommon',3,{pierceCount:1,dmg:.06}),
  c('Gunner','g_ricochet_lead','Ricochet Geometry','Bullets bounce off walls +1 time, seeking nearby angles.','chain','uncommon',3,{ricochetCount:1,dmg:.05}),
  c('Gunner','g_bleed_rounds','Serrated Flechettes','Shots have 35% chance to inflict stacking Bleed (22% weapon dmg/s).','bleed','uncommon',3,{bleedChance:.35,bleedPower:.22}),
  c('Gunner','g_incendiary','Incendiary Jacket','Shots ignite targets for burning fire DoT and +10% damage.','blast','uncommon',3,{burnChance:.35,dmg:.10}),
  c('Gunner','g_cryo_rounds','Cryo-Cored Shells','Shots chill enemies by 25% for 2s; chilled targets take +12% crit chance.','cold','uncommon',3,{cryoChance:.40,cryoCrit:.12}),
  c('Gunner','g_shock_rounds','Arc-Tipped Rounds','Shots shock targets for 2.5s; shocked foes take +14% damage.','chain','uncommon',3,{shockChance:.35,shockVuln:.14}),
  c('Gunner','g_acid_rounds','Corrosive Shells','Hits melt 18% of remaining enemy armor plating and apply acid DoT.','zone','uncommon',3,{armorShred:.35,acidChance:.35}),
  c('Gunner','g_void_rounds','Null-Matter Slugs','Hits pull light targets slightly inward and deal +14% damage vs elites.','nova','uncommon',3,{eliteDmg:.14,voidPull:.25}),
  c('Gunner','g_last_nova','Final Round Detonation','The last bullet in your magazine explodes in a 2.8m shockwave (90% dmg). +10 max HP.','blast','uncommon',2,{lastShotNova:.90,maxHp:10}),
  c('Gunner','g_reload_wave','Vent-Heat Reload','Completing a reload emits a 3.2m concussive pulse that staggers foes. +4% damage reduction.','wave','uncommon',2,{reloadNova:45,armor:.04}),
  c('Gunner','g_focus_crit','Bullet-Time Deadeye','+25% critical chance and +35% crit damage while in Focus.','focus','uncommon',3,{focusCrit:.25,focusCritMult:.35}),
  c('Gunner','g_focus_rate','Hyper-Cycle Focus','+28% fire rate while Focus is active.','focus','uncommon',3,{focusRate:.28}),
  c('Gunner','g_crit_refund','Precision Recycling','Critical hits have a 45% chance to refund 1 round straight to the mag.','mag','uncommon',2,{critRefund:.45}),
  c('Gunner','g_burst_fire','Double-Tap Mechanism','Every 4th trigger pull fires an extra free shot immediately.','rate','uncommon',2,{burstEvery:4}),
  c('Gunner','g_shrapnel_kill','Fragmentation Kills','Enemies killed by firearms burst into 4 radial shrapnel needles.','split','uncommon',3,{shrapnelKill:4}),
  c('Gunner','g_slide_counter','Slide Counter-Fire','Sliding fires a 3-round spread toward your aim line automatically.','slide','uncommon',2,{dodgeCounterShot:3}),
  c('Gunner','g_focus_reload','Time-Pocket Reload','Activating Focus instantly reloads 50% of your active magazine.','focus','uncommon',2,{focusAutoReload:.50}),
  c('Gunner','g_smg_storm','Bulletstorm Feed','SMGs and Rifles gain +16% fire rate and +12% clip refund chance.','rate','uncommon',3,{rate:.16,clipRefund:.12},'auto'),
  c('Gunner','g_sniper_over','Anti-Materiel Bore','Rifles & Snipers gain +2 pierce and +30% crit damage.','crit','uncommon',2,{pierceCount:2,critMult:.30},'sniper'),
  c('Gunner','g_buckshot_plus','Magnum Buckshot','Shotguns fire +2 extra pellets per blast.','split','uncommon',3,{extraProj:2},'shotgun'),
  c('Gunner','g_warhead_wide','High-Yield Warhead','Launchers gain +28% blast radius and +20% blast damage.','blast','uncommon',3,{blastScale:.28,dmg:.20},'launcher'),
  c('Gunner','g_boss_buster','Bunker Buster','+24% firearm damage against Bosses and Warlords.','fury','uncommon',3,{bossDmg:.24}),
  c('Gunner','g_suppressor_pin','Suppressive Fire','Rapid hits on the same target stack +6% damage per hit (up to 6 stacks).','streak','uncommon',2,{rampDmg:.06}),
  c('Gunner','g_armor_piercer','Depleted Uranium','Ignore 40% of enemy armor plating and +12% weapon damage.','damage','uncommon',2,{armorIgnore:.40,dmg:.12}),
  c('Gunner','g_kill_heal','Blood-Lead Siphon','Firearm kills restore +2 HP; critical kills restore +4 HP.','heal','uncommon',3,{heal:2,critKillHeal:2}),
  c('Gunner','g_energy_cell','Overclocked Cell','Energy firearms gain +22% damage and +1 chain target.','energy','uncommon',2,{dmg:.22,chainCount:1},'energy'),

  // --- RARE (24): PoE Support Gems — Split, Fork, Chain, Zones, Synergies ---
  c('Gunner','g_split_shot','Split-Shot Support','Projectiles split into 2 angled projectiles on first hit (65% dmg).','split','rare',2,{splitCount:2}),
  c('Gunner','g_fork_shot','Forking Ballistics','Piercing hits fork off at ±28° into 2 additional trajectories.','split','rare',2,{forkCount:2}),
  c('Gunner','g_chain_arc','Arc-Chain Support','Bullets chain lightning to +2 nearby enemies on impact (55% dmg).','chain','rare',3,{chainCount:2}),
  c('Gunner','g_multishot','Twin-Barrel Support','Fire +1 additional projectile per trigger pull in a tight fan.','split','rare',3,{extraProj:1}),
  c('Gunner','g_explosive_tip','Explosive Payload','28% of shots detonate on impact in a 2.3m blast (60% dmg).','blast','rare',3,{explosiveChance:.28,explosiveRadius:2.3,explosiveDmg:.60}),
  c('Gunner','g_homing_smart','Smart-Link Tracker','Bullets curve smoothly toward enemies near your line of fire.','crit','rare',2,{homingStrength:3.8}),
  c('Gunner','g_micro_rockets','Micro-Missile Pod','Every 5th shot launches a homing micro-missile (125% weapon dmg, 2.4m blast).','blast','rare',2,{microMissile:5}),
  c('Gunner','g_burn_pool','Thermite Ground','Explosive or incendiary kills leave a 3s burning thermite pool.','zone','rare',2,{burnZone:1}),
  c('Gunner','g_frost_pool','Cryo-Vent Spill','Cryo hits have 30% chance to form a 3.5s frost zone slowing foes 45%.','cold','rare',2,{frostZone:1}),
  c('Gunner','g_shock_pool','Static Field Rounds','Shock hits create a 3s ionized zone that zaps enemies inside.','chain','rare',2,{shockZone:1}),
  c('Gunner','g_acid_pool','Caustic Vat Rounds','Corrosive kills spill a 4s acid pool melting armor and HP.','zone','rare',2,{acidZone:1}),
  c('Gunner','g_hemorrhage','Hemorrhage Pop','Enemies reaching 5 Bleed stacks violently burst for 140% weapon dmg in 3m.','bleed','rare',1,{bleedPop:1.4,bleedChance:.25}),
  c('Gunner','g_thermal_shock','Thermal Shock','Hitting a chilled enemy with fire or vice versa triggers a 110% dmg blast.','nova','rare',2,{thermalShock:1.1}),
  c('Gunner','g_shatter_kill','Cryo Shatter','Killing a chilled foe bursts 6 freezing shards in all directions.','cold','rare',2,{shatterOnKill:6}),
  c('Gunner','g_overload_arc','Overload Cascade','Hitting a shocked enemy chains an extra lightning arc to 2 foes.','chain','rare',2,{overloadArc:2}),
  c('Gunner','g_crit_shock','Critical Shockwave','Critical shots unleash a 2.6m kinetic shockwave for 55% hit damage.','nova','rare',2,{critNova:.55}),
  c('Gunner','g_focus_nova','Time-Lock Detonation','Activating Focus freezes nearby foes for 1.5s and boosts dmg +22%.','focus','rare',2,{focusStunPulse:1.5,focusDamage:.22}),
  c('Gunner','g_focus_kill','Chrono Extension','Firearm kills during Focus extend Focus by 0.6s and restore 15% mag. +8 max HP.','focus','rare',2,{focusKillExtend:.6,focusKillMag:.15,maxHp:8}),
  c('Gunner','g_rail_charge','Rail-Capacitor','Not firing for 0.8s charges your next shot for +85% dmg and +3 pierce.','energy','rare',2,{railCharge:.85}),
  c('Gunner','g_ricochet_crit','Bank-Shot Assassin','Ricocheted bullets gain +45% damage and guaranteed critical hits.','chain','rare',2,{ricochetBonus:.45},'g_ricochet_lead'),
  c('Gunner','g_launcher_napalm','Napalm Warheads','Launcher explosions leave huge burning pools for 4.5s.','zone','rare',2,{burnZone:2,blastScale:.18},'launcher'),
  c('Gunner','g_shotgun_slug','Dragonbreath Slugs','Shotgun pellets ignite targets and pierce +2 enemies.','blast','rare',2,{burnChance:.6,pierceCount:2},'shotgun'),
  c('Gunner','g_reload_over','Overclocked Reload','Reloading grants +35% fire rate and +20% crit chance for 3s.','reload','rare',2,{reloadHaste:.35}),
  c('Gunner','g_tactical_aegis','Ballistic Aegis','Every 5 firearm kills restores 8 armor and grants a 1.2s 50% damage reduction.','armor','rare',2,{killArmor:8,focusShield:10}),

  // --- EPIC (15): Major build transformations ---
  c('Gunner','g_volley_fan','Fan-Fire Volley','Fire +2 extra projectiles in a wide fan; +15% projectile speed.','split','epic',2,{extraProj:2,projSpeed:.15}),
  c('Gunner','g_echo_volley','Echo Chamber','25% chance for every shot to trigger a full delayed echo shot 0.14s later.','wave','epic',2,{echoCast:.25}),
  c('Gunner','g_chain_storm','Tesla Payload','Projectiles chain +3 times and apply Shock on every jump.','chain','epic',1,{chainCount:3,shockChance:.5}),
  c('Gunner','g_split_hydra','Hydra Fragmentation','Projectiles split into 3 shards on hit AND pierce +1 target.','split','epic',1,{splitCount:3,pierceCount:1}),
  c('Gunner','g_cluster_rounds','Micro-Cluster Rounds','Every shot has 40% chance to detonate into 3 secondary bomblets.','blast','epic',1,{explosiveChance:.40,explosiveRadius:2.8,explosiveDmg:.75,shrapnelKill:3}),
  c('Gunner','g_focus_singularity','Chrono-Singularity','Kills during Focus pull enemies within 4.5m inward and explode for 85 dmg.','focus','epic',1,{focusSingularity:85}),
  c('Gunner','g_bottomless_fury','Bottomless Fury','While below 35% magazine, +45% fire rate and 50% chance not to consume ammo.','mag','epic',1,{lowMagFury:.45,clipRefund:.25}),
  c('Gunner','g_crimson_cascade','Crimson Cascade','All firearm hits inflict Bleed; bleeding enemies spread Bleed on death.','bleed','epic',1,{bleedChance:.65,bleedPower:.35,bleedPop:1.2}),
  c('Gunner','g_elemental_prism','Prismatic Munitions','Every shot cycles Fire, Cryo, and Shock with +25% status explosion damage.','nova','epic',1,{burnChance:.45,cryoChance:.45,shockChance:.45,thermalShock:.8}),
  c('Gunner','g_gatling_spool','Rotary Spool-Up','Continuous fire ramps fire rate up to +60% and +20% damage.','rate','epic',1,{spoolUp:.60}),
  c('Gunner','g_sniper_rail','Orbital Rail-Link','Critical hits call down a vertical piercing beam for 110% weapon damage.','crit','epic',1,{critNova:1.1}),
  c('Gunner','g_launcher_mirv','MIRV Submunitions','Launcher blasts spawn 4 mini-warheads in a ring around impact.','blast','epic',1,{shrapnelKill:6,explosiveRadius:1.2,blastScale:.25},'launcher'),
  c('Gunner','g_void_breach','Void Breach Rounds','Critical hits tear open a 3s Void Zone that drags enemies in and shreds HP.','zone','epic',1,{voidZone:1,crit:.08}),
  c('Gunner','g_execute_chain','Executioner Protocol','Killing an enemy below 35% HP resets slide and fires a free piercing bolt.','fury','epic',1,{executeBonus:.40,shrapnelKill:3}),
  c('Gunner','g_juggernaut_rig','Exo-Ballistic Rig','+35 max HP, +12% armor reduction, and +25% damage while above 50% armor.','armor','epic',1,{maxHp:35,armor:.12,dmg:.18}),

  // --- LEGENDARY (8): Build-defining Gunner engines ---
  c('Gunner','g_leg_bullethell','Lead Tempest','+3 projectiles per shot, +1 pierce, and +1 wall ricochet +30 max HP.','split','legendary',1,{extraProj:3,pierceCount:1,ricochetCount:1,maxHp:30}),
  c('Gunner','g_leg_timegod','Chrono Sovereign','Focus lasts 60% longer, grants guaranteed crits, and reloads automatically +10% damage reduction.','focus','legendary',1,{focus:.60,focusCrit:1.0,focusAutoReload:1.0,armor:.10}),
  c('Gunner','g_leg_gauss','Hyper-Gauss Core','Every 3rd shot fires a massive piercing rail-beam dealing 220% damage + shockwave +20 max HP.','energy','legendary',1,{railCharge:1.2,pierceCount:3,critNova:.8,maxHp:20}),
  c('Gunner','g_leg_artillery','Walking Barrage','Every 3rd shot launches 2 homing micro-missiles that leave burning zones +6% damage reduction.','blast','legendary',1,{microMissile:3,burnZone:2,explosiveChance:.35,explosiveDmg:.70,armor:.06}),
  c('Gunner','g_leg_plague','Meltdown Arsenal','Hits apply Bleed, Acid, and Shock simultaneously; kills explode in caustic pools Critical kills restore 4 HP.','zone','legendary',1,{bleedChance:.6,acidChance:.6,shockChance:.6,acidZone:1,bleedPop:1.6,critKillHeal:4}),
  c('Gunner','g_leg_ricochet','Pinball Executioner','Bullets bounce 4 times off walls, split once, and gain +35% damage per bounce +25 max HP.','chain','legendary',1,{ricochetCount:4,splitCount:1,ricochetBonus:.35,maxHp:25}),
  c('Gunner','g_leg_trigger','Infinite Magazine','65% chance not to consume ammo; reloading unleashes a massive 140-dmg shockwave +8% damage reduction.','mag','legendary',1,{clipRefund:.65,reloadNova:140,armor:.08}),
  c('Gunner','g_leg_assassin','Zero-Point Deadeye','+30% crit chance, +90% crit damage, and crits chain to 2 nearby targets Critical kills restore 6 HP.','crit','legendary',1,{crit:.30,critMult:.90,chainCount:2,critKillHeal:6}),

  // --- MYTHIC (4): Capstone Gunner ascensions ---
  c('Gunner','g_myt_apocalypse','Armageddon Ordinance','All bullets become explosive, split into 2, pierce 2, and trigger thermal shocks +10% damage reduction.','blast','mythic',1,{explosiveChance:.85,explosiveRadius:3.0,explosiveDmg:.85,splitCount:2,pierceCount:2,thermalShock:1.0,armor:.10}),
  c('Gunner','g_myt_singularity','Event-Loop Barrage','55% echo shot chance, +2 extra projectiles, and crits spawn Void Singularities +40 max HP.','nova','mythic',1,{echoCast:.55,extraProj:2,voidZone:2,critNova:.9,maxHp:40}),
  c('Gunner','g_myt_chronos','Timeless Gunslinger','Double Focus recovery, +50% Focus fire rate, +1s Focus on kill, and bullets home in +8% damage reduction.','focus','mythic',1,{focusRegen:1.0,focusRate:.50,focusKillExtend:1.0,homingStrength:5.0,armor:.08}),
  c('Gunner','g_myt_omega','Omega Ballistics','+30% weapon damage, +25% fire rate, +25% crit chance, and every kill triggers shrapnel + chain, +40 max HP.','damage','mythic',1,{dmg:.30,rate:.25,crit:.25,shrapnelKill:6,chainCount:3,maxHp:40})
]

const MAGE=[
  // --- COMMON (28): Exosuit Capacitor/Energy, Spell Tempo, Force Blast & Shield basics ---
  c('Mage','m_cap_cell','Auxiliary Capacitor','+24 maximum Exosuit Energy.','energy','common',5,{maxEnergy:24}),
  c('Mage','m_cap_regen','Dynamo Coils','+22% Exosuit Energy recharge rate.','energy','common',5,{energyRegen:.22}),
  c('Mage','m_cap_eff','Superconducting Conduit','Reduce Exosuit Energy cost of casts by 12%.','energy','common',4,{energyCostScale:-.12}),
  c('Mage','m_cap_delay','Rapid Venting','Reduce Energy recharge delay after casting by 20%.','energy','common',4,{energyDelayScale:-.20}),
  c('Mage','m_cast_tempo','Kinetic Accelerator','+10% casting speed across all Exosuit emitters.','rate','common',5,{rate:.10}),
  c('Mage','m_spell_amp','Harmonic Amplifier','+10% spell power on all Exosuit attacks.','damage','common',5,{dmg:.10}),
  c('Mage','m_spell_reach','Extended Projection','+18% spell projectile speed and +16% effective range.','speed','common',4,{projSpeed:.18,projRange:.16}),
  c('Mage','m_spell_area','Expanded Aperture','+16% spell AoE radius across all casts.','wave','common',4,{castArea:.16}),
  c('Mage','m_spell_crit','Focused Resonance','+7% spell critical chance and +18% crit damage.','crit','common',4,{crit:.07,critMult:.18}),
  c('Mage','m_shield_cap','Aegis Lattice','+16 maximum Exosuit Mana Shield.','armor','common',5,{shieldMax:16}),
  c('Mage','m_shield_regen','Fast-Cycle Barrier','Exosuit Shield begins recharging 20% faster and regenerates 25% faster.','armor','common',4,{shieldRegen:.25}),
  c('Mage','m_force_aoe','Force Blast: Wide Pulse','+22% Force Blast AoE radius.','blast','common',5,{forceRadius:.22}),
  c('Mage','m_force_range','Force Blast: Long Wave','+22% Force Blast travel distance and reach.','wave','common',5,{forceRange:.22}),
  c('Mage','m_force_cd','Force Blast: Rapid Vent','Reduce Force Blast cooldown by 14%.','speed','common',5,{forceCdScale:-.14}),
  c('Mage','m_energy_kill','Energy Siphon','Enemy kills immediately restore +10 Exosuit Energy.','energy','common',4,{killEnergy:10}),
  c('Mage','m_energy_slide','Kinetic Slide-Vent','Sliding restores +18 Exosuit Energy and starts recharge immediately.','slide','common',3,{slideEnergy:18}),
  c('Mage','m_overcharge','High-Charge Surge','Deal +18% spell damage while above 65% Exosuit Energy.','energy','common',3,{highEnergyDmg:.18}),
  c('Mage','m_desperation','Low-Charge Overload','+18% spell crit chance while below 40% Exosuit Energy.','fury','common',3,{lowEnergyCrit:.18}),
  c('Mage','m_shield_thorns','Reflective Barrier','Taking shield damage arcs 45 kinetic damage back to nearby foes.','armor','common',3,{shieldThorns:45}),
  c('Mage','m_armor_melt','Ionized Erosion','Spells shred 22% of enemy armor plating on impact.','zone','common',4,{armorShred:.22}),
  c('Mage','m_spell_mark','Resonance Tag','Spell hits mark targets to take +10% damage for 4s.','crit','common',3,{vulnMark:.10}),
  c('Mage','m_vital_suit','Reinforced Exo-Frame','+12 max HP and +5% damage reduction.','heart','common',4,{maxHp:12,armor:.05}),
  c('Mage','m_stim_charge','Biotic Capacitor','Using a med stim also restores 50% Energy and 20 Shield.','heal','common',3,{stimEnergy:50,stimShield:20}),
  c('Mage','m_boss_beam','Titan Disrupter','+22% spell damage against Bosses and Warlords.','fury','common',3,{bossDmg:.22}),
  c('Mage','m_execute_arc','Collapse Threshold','+25% spell damage to targets below 30% HP.','damage','common',3,{executeBonus:.25}),
  c('Mage','m_stride_cast','Hover-Stride','+0.32 movement speed and +10% spell power while moving.','speed','common',4,{speed:.32,rush:.10}),
  c('Mage','m_close_burst','Point-Blank Emitter','+18% spell damage to enemies within 4.5m.','blast','common',3,{pointBlank:.18}),
  c('Mage','m_far_lens','Far-Field Optics','+18% spell damage to enemies beyond 8.5m.','crit','common',3,{longshot:.18}),

  // --- UNCOMMON (26): Elemental infusions, Force Blast variants, Projectile basics ---
  c('Mage','m_pierce_cast','Phase-Through Cast','Spell projectiles pierce +1 additional enemy per stack.','split','uncommon',3,{pierceCount:1,dmg:.06}),
  c('Mage','m_ricochet_cast','Reflective Orb Matrix','Spell projectiles bounce off walls +1 time with +15% damage.','chain','uncommon',3,{ricochetCount:1,ricochetBonus:.15}),
  c('Mage','m_extra_target','Multi-Lock Array','Auto-targeted forms (Satellite, Zap) acquire +1 additional target.','crit','uncommon',4,{extraTargets:1}),
  c('Mage','m_force_charge','Force Blast: Extra Capacitor','+1 maximum Force Blast charge.','blast','uncommon',3,{forceCharges:1}),
  c('Mage','m_force_targets','Force Blast: Echo Ripple','Force Blast triggers +1 secondary shockwave pulse hitting additional targets.','wave','uncommon',3,{forceExtraWaves:1}),
  c('Mage','m_force_refund','Force Blast: Feedback Loop','Force Blast restores +20 Energy and +8 Energy per enemy hit.','energy','uncommon',2,{forceEnergyRefund:8}),
  c('Mage','m_force_shield','Force Blast: Barrier Surge','Casting Force Blast restores 16 Exosuit Shield.','armor','uncommon',3,{forceShieldRestore:16}),
  c('Mage','m_crit_energy','Arcane Feedback','Spell critical hits immediately restore +12 Exosuit Energy.','energy','uncommon',3,{critEnergy:12}),
  c('Mage','m_shield_leech','Aegis Siphon','Spell kills restore +5 Exosuit Shield.','armor','uncommon',3,{shieldLeech:5}),
  c('Mage','m_burn_cast','Solar Ignition','Spells have 40% chance to ignite enemies for intense burning DoT.','blast','uncommon',3,{burnChance:.40,dmg:.08}),
  c('Mage','m_frost_cast','Cryo-Flux Infusion','Spells chill enemies by 30% for 2.2s and grant +12% crit chance vs chilled.','cold','uncommon',3,{cryoChance:.45,cryoCrit:.12}),
  c('Mage','m_shock_cast','Voltaic Infusion','Spells shock enemies for 2.5s, increasing damage they take by 15%.','chain','uncommon',3,{shockChance:.40,shockVuln:.15}),
  c('Mage','m_acid_cast','Caustic Plasma','Spells corrode armor plating and inflict stacking acid burn.','zone','uncommon',3,{acidChance:.40,armorShred:.30}),
  c('Mage','m_bleed_cast','Monomolecular Shards','Spell hits have 35% chance to inflict deep kinetic Bleed stacks.','bleed','uncommon',3,{bleedChance:.35,bleedPower:.24}),
  c('Mage','m_force_burn','Force Blast: Incinerate','Force Blast ignites all struck foes and leaves a burning ground ring.','blast','uncommon',2,{forceBurn:1,burnZone:1}),
  c('Mage','m_force_freeze','Force Blast: Flash Freeze','Force Blast freezes non-boss enemies for 1.6s and chills bosses.','cold','uncommon',2,{forceFreeze:1.6}),
  c('Mage','m_force_shock','Force Blast: Arc Surge','Force Blast shocks enemies and arcs lightning to 2 nearby targets.','chain','uncommon',2,{forceShock:2}),
  c('Mage','m_shield_break','Capacitor Discharge','When your Exosuit Shield breaks, unleash a 4.5m 110-dmg stun nova.','nova','uncommon',2,{shieldNova:110}),
  c('Mage','m_vent_pulse','Thermal Vent Pulse','Holding [R] to recharge energy emits a 3m pulse knocking enemies back.','wave','uncommon',2,{ventNova:45}),
  c('Mage','m_orb_blast','Orb Detonation','Orb & Rift projectiles explode on contact for +25% AoE radius.','blast','uncommon',3,{castArea:.25,explosiveRadius:1.2},'orb'),
  c('Mage','m_beam_focus','Prism Focusing Lens','Beam & Prism casts gain +22% damage and pierce all targets cleanly.','energy','uncommon',3,{dmg:.22,pierceCount:2},'beam'),
  c('Mage','m_sat_overclock','Orbital Uplink','Satellite beams strike +1 extra target and deal +18% damage.','nova','uncommon',3,{extraTargets:1,dmg:.18},'satellite'),
  c('Mage','m_zap_conduct','High-Voltage Arc','Zap & Fork casts chain to +2 extra enemies on hit.','chain','uncommon',3,{chainCount:2},'zap'),
  c('Mage','m_quake_tremor','Tectonic Aftershock','Quake & Orbit pulses expand 28% wider and stagger enemies harder.','wave','uncommon',3,{castArea:.28,knockback:.45},'quake'),
  c('Mage','m_elite_purge','Priority Purge','+20% spell damage against Elite and Specialist enemies.','damage','uncommon',3,{eliteDmg:.20}),
  c('Mage','m_kill_haste','Flux Momentum','Spell kills grant +14% movement speed and +12% cast speed for 2.5s.','speed','uncommon',3,{killHaste:.14,killRate:.12}),

  // --- RARE (24): Includes 10-LEVEL FORCE BLAST DAMAGE PROGRESSION + PoE Spell Support Gems ---
  c('Mage','m_force_dmg','Force Blast: Power Core','Rare Progression (10 Levels): +28% Force Blast damage per level (major milestones at LV 5 & LV 10).','blast','rare',10,{forceDmgLevel:1}),
  c('Mage','m_multicast_proj','Greater Multiple Projectiles','Fire +1 additional spell projectile per cast in a controlled spread.','split','rare',3,{extraProj:1}),
  c('Mage','m_split_spell','Spell Split Support','Spell projectiles split into 2 angled bolts on first impact (65% dmg).','split','rare',2,{splitCount:2}),
  c('Mage','m_fork_spell','Spell Fork Support','Piercing spells fork into 2 ±28° projectiles after passing through a foe.','split','rare',2,{forkCount:2}),
  c('Mage','m_chain_spell','Spell Chain Support','Spell hits arc to +2 additional nearby targets (60% dmg).','chain','rare',3,{chainCount:2}),
  c('Mage','m_homing_spell','Guided Resonance','Manual spell projectiles gain smooth mid-flight homing guidance.','crit','rare',2,{homingStrength:3.8}),
  c('Mage','m_secondary_wave','Secondary Shockwave','Spell impacts trigger a 2.4m secondary shockwave for 55% spell damage.','wave','rare',3,{explosiveChance:.45,explosiveRadius:2.4,explosiveDmg:.55}),
  c('Mage','m_echo_spell','Spell Echo Support','22% chance on cast to fire a zero-cost delayed echo cast 0.16s later.','wave','rare',2,{echoCast:.22}),
  c('Mage','m_burn_zone','Scorched Earth Zone','Spell impacts leave a 3.5s burning magma zone dealing fire DoT.','zone','rare',2,{burnZone:1}),
  c('Mage','m_frost_zone','Glacial Field Zone','Spell impacts leave a 3.5s frost zone chilling enemies by 45% and boosting crit.','cold','rare',2,{frostZone:1}),
  c('Mage','m_shock_zone','Storm Ground Zone','Spell impacts leave a 3.2s lightning field zapping foes inside.','chain','rare',2,{shockZone:1}),
  c('Mage','m_acid_zone','Blight Pool Zone','Spell impacts spawn a 4s corrosive pool shredding armor and health.','zone','rare',2,{acidZone:1}),
  c('Mage','m_void_zone','Gravity Well Zone','Spell impacts tear a 3s Void Pool that pulls foes inward and crushes them.','nova','rare',2,{voidZone:1}),
  c('Mage','m_thermal_react','Thermal Detonation','Combining Burn & Chill triggers an explosive 120% spell damage reaction.','nova','rare',2,{thermalShock:1.2,burnChance:.25,cryoChance:.25}),
  c('Mage','m_shatter_nova','Frost Shatter Nova','Killing chilled foes bursts 6 piercing ice lances in a ring.','cold','rare',2,{shatterOnKill:6,cryoChance:.25}),
  c('Mage','m_overload_chain','Overload Resonance','Striking shocked targets triggers 2 extra high-voltage chain arcs.','chain','rare',2,{overloadArc:2,shockChance:.25}),
  c('Mage','m_crit_nova','Astral Crit Nova','Spell crits unleash a 2.8m astral shockwave dealing 65% hit damage.','nova','rare',2,{critNova:.65}),
  c('Mage','m_force_pull','Force Blast: Singularity','Force Blast pulls enemies into the blast center before detonating.','nova','rare',1,{forcePull:1,forceRadius:.18}),
  c('Mage','m_force_reset','Force Blast: Momentum','Eliminating 3+ enemies with Force Blast immediately refunds 1 charge.','blast','rare',1,{forceKillReset:1}),
  c('Mage','m_arcane_dart','Autonomous Drone Dart','Every 4th cast launches a seeking arcane dart (120% dmg, 2.2m blast).','energy','rare',2,{microMissile:4}),
  c('Mage','m_zero_delay','Zero-Delay Capacitor','Exosuit Energy begins regenerating almost instantly after casting (-45% delay, +18% regen).','energy','rare',2,{energyDelayScale:-.45,energyRegen:.18}),
  c('Mage','m_energy_shield','Flux-to-Barrier','25% of Energy spent on casting converts directly into Exosuit Shield.','armor','rare',2,{spendToShield:.25}),
  c('Mage','m_blood_surge','Overdrive Conduit','When Energy is empty, cast using 6% Shield instead of blocking.','energy','rare',1,{shieldCast:1,shieldMax:20}),
  c('Mage','m_hemorrhage_m','Rupture Pulse','5 Bleed stacks from kinetic spells erupt for 150% spell dmg in 3m.','bleed','rare',1,{bleedPop:1.5,bleedChance:.30}),

  // --- EPIC (15): High-impact PoE Mage transformations ---
  c('Mage','m_epic_barrage','Tri-Emitter Volley','Cast +2 additional spell projectiles per attack with +15% projectile speed.','split','epic',2,{extraProj:2,projSpeed:.15}),
  c('Mage','m_epic_chain','Chain-Lightning Matrix','All spells chain +3 times and apply Shock on every bounce.','chain','epic',1,{chainCount:3,shockChance:.55}),
  c('Mage','m_epic_prism','Elemental Convergence','Spells roll Fire, Frost, and Shock together and amplify elemental reactions +90%.','nova','epic',1,{burnChance:.45,cryoChance:.45,shockChance:.45,thermalShock:.90}),
  c('Mage','m_epic_echo','Resonant Twin-Cast','40% chance for every spell to cast a full delayed echo at zero energy cost.','wave','epic',1,{echoCast:.40}),
  c('Mage','m_epic_force_nova','Force Blast: Triple Cataclysm','Force Blast fires 2 additional expanding shockwaves and +35% radius.','blast','epic',1,{forceExtraWaves:2,forceRadius:.35}),
  c('Mage','m_epic_reactor','Cold-Fusion Core','+60 max Energy, +45% Energy regen, and -20% cast energy cost.','energy','epic',1,{maxEnergy:60,energyRegen:.45,energyCostScale:-.20}),
  c('Mage','m_epic_sats','Orbital Constellation','Auto-targeted forms gain +3 additional targets and +22% damage.','nova','epic',1,{extraTargets:3,dmg:.22}),
  c('Mage','m_epic_split','Fracture Prism','Spell projectiles split into 3 bolts on impact and bounce off walls twice.','split','epic',1,{splitCount:3,ricochetCount:2}),
  c('Mage','m_epic_void','Event-Horizon Field','Critical spells spawn a huge Void Zone that drags enemies inward and crushes armor.','zone','epic',1,{voidZone:2,crit:.10,armorShred:.30}),
  c('Mage','m_epic_aegis','Fortress Exo-Suit','+45 Exosuit Shield, +40% shield regen, and +25% spell damage while shielded.','armor','epic',1,{shieldMax:45,shieldRegen:.40,shieldedDmg:.25}),
  c('Mage','m_epic_cataclysm','Seismic Resonance','All spell impacts have 65% chance to trigger a 3m shockwave (75% dmg).','blast','epic',1,{explosiveChance:.65,explosiveRadius:3.0,explosiveDmg:.75}),
  c('Mage','m_epic_hypercast','Hyper-Capacitor','+32% cast speed and casting restores 3% shield per crit.','rate','epic',1,{rate:.32,critEnergy:10,shieldLeech:4}),
  c('Mage','m_epic_force_void','Force Blast: Gravity Collapse','Force Blast creates a 4s Void Zone at target and cuts cooldown by 25%.','zone','epic',1,{forcePull:1,voidZone:1,forceCdScale:-.25}),
  c('Mage','m_epic_shatter','Absolute Zero','All spells chill + freeze-shatter on kill; +30% crit damage vs chilled foes.','cold','epic',1,{cryoChance:.75,shatterOnKill:8,critMult:.30,frostZone:1}),
  c('Mage','m_epic_tempest','Stormcaller Array','Spell kills erupt into 5 crackling arc bolts seeking nearby threats.','chain','epic',1,{shrapnelKill:5,overloadArc:3,shockZone:1}),

  // --- LEGENDARY (8): Build-defining Mage engines ---
  c('Mage','m_leg_archmage','Arch-Capacitor Engine','+100 max Energy; gain +1% spell power for every 2 current Energy +20 max HP.','energy','legendary',1,{maxEnergy:100,archmageScale:.005,energyRegen:.30,maxHp:20}),
  c('Mage','m_leg_nova','Supernova Conduit','Force Blast gains +2 charges, +50% radius, +60% damage, and leaves burning + void zones +20 max HP.','blast','legendary',1,{forceCharges:2,forceRadius:.50,forceDmgBonus:.60,burnZone:1,voidZone:1,maxHp:20}),
  c('Mage','m_leg_hydra','Hydra Constellation','+3 spell projectiles, +2 splits, +2 chains, and smooth homing guidance +30 max Shield.','split','legendary',1,{extraProj:3,splitCount:2,chainCount:2,homingStrength:4.2,shieldMax:30}),
  c('Mage','m_leg_chrono','Perpetual Echo','65% Spell Echo chance, +35% cast speed, and kills restore 25 Energy Kills restore 8 Shield.','wave','legendary',1,{echoCast:.65,rate:.35,killEnergy:25,shieldLeech:8}),
  c('Mage','m_leg_elemental','Cataclysmic Trinity','Every cast triggers Fire, Frost, and Shock pools with +150% Thermal Shock blasts +40 max Shield.','zone','legendary',1,{burnZone:1,frostZone:1,shockZone:1,thermalShock:1.5,burnChance:.6,cryoChance:.6,shockChance:.6,shieldMax:40}),
  c('Mage','m_leg_immortal','Aegis Singularity','+80 max Shield, kills restore +12 Shield, and shield break casts free Force Blast.','armor','legendary',1,{shieldMax:80,shieldLeech:12,shieldNova:180}),
  c('Mage','m_leg_orbital','Skyfall Grid','+4 auto-targets, every 3rd cast launches 2 seeking arcane missiles, +30% AoE +50% Shield regen.','nova','legendary',1,{extraTargets:4,microMissile:3,castArea:.30,shieldRegen:.5}),
  c('Mage','m_leg_overload','Zero-Point Beam','+35% crit chance, +100% crit damage, and spell crits detonate in 3.6m novas +20 max HP.','crit','legendary',1,{crit:.35,critMult:1.0,critNova:1.0,maxHp:20}),

  // --- MYTHIC (4): Capstone Mage ascensions ---
  c('Mage','m_myt_infinity','Infinite Reactor','Zero cast delay, +100% Energy regen, -40% cast cost, and +30% spell power, +50 max Shield.','energy','mythic',1,{energyDelayScale:-.9,energyRegen:1.0,energyCostScale:-.40,dmg:.30,shieldMax:50}),
  c('Mage','m_myt_cosmic','Cosmic Cascade','Spells fire +3 projectiles, pierce 3, chain 3, split into 2, and echo 50% +30 max HP.','split','mythic',1,{extraProj:3,pierceCount:3,chainCount:3,splitCount:2,echoCast:.50,maxHp:30}),
  c('Mage','m_myt_forcegod','Force Sovereign','Force Blast deals +80% damage, +60% radius, +2 charges, 40% faster cooldown, and resets on multi-kill, +40 max Shield.','blast','mythic',1,{forceDmgBonus:.8,forceRadius:.60,forceCharges:2,forceCdScale:-.40,forceKillReset:1,forceExtraWaves:2,shieldMax:40}),
  c('Mage','m_myt_rift','Rift Sovereign','All elemental zones active, +40% AoE, +30% cast speed, and crits spawn singularities +50% Shield regen.','nova','mythic',1,{voidZone:2,burnZone:1,frostZone:1,shockZone:1,castArea:.40,rate:.30,critNova:1.1,shieldRegen:.5})
]

const WEAVER=[
  // --- COMMON (28): Melee weight, reach, combo flow, Slashing Dash & defense ---
  c('Weaver','w_blade_honing','Monomolecular Edge','+12% melee weapon damage.','blade','common',5,{edge:.12}),
  c('Weaver','w_kinetic_swing','Kinetic Wrist-Drive','+10% melee attack speed.','rate','common',5,{tempo:.10}),
  c('Weaver','w_long_edge','Extended Reach','+0.24m melee blade reach.','blade','common',5,{reachBonus:.24}),
  c('Weaver','w_wide_cleave','Sweeping Form','+18° wider melee slash arc.','wave','common',4,{arcBonus:Math.PI/10}),
  c('Weaver','w_dash_dist','Slashing Dash: Long Stride','+22% Slashing Dash travel distance.','slide','common',5,{dashDist:.22}),
  c('Weaver','w_dash_width','Slashing Dash: Wide Cut','+22% Slashing Dash slash width and AoE.','wave','common',5,{dashWidth:.22}),
  c('Weaver','w_dash_cd','Slashing Dash: Quick Recovery','Reduce Slashing Dash cooldown by 14%.','speed','common',5,{dashCdScale:-.14}),
  c('Weaver','w_combo_win','Fluid Cadence','Extend combo continuation window by +0.55s and +8% combo damage.','cyclone','common',3,{comboWindow:.55,comboEscalate:.08}),
  c('Weaver','w_bleed_edge','Serrated Edge','Melee hits have 35% chance to inflict stacking Bleed (28% dmg/s).','bleed','common',4,{bleedChance:.35,bleedPower:.28}),
  c('Weaver','w_crit_edge','Lethal Precision','+8% melee critical chance and +20% crit damage.','crit','common',4,{crit:.08,critMult:.20}),
  c('Weaver','w_armor_crack','Armor-Splitting Cut','Melee strikes shred 25% of enemy armor plating on hit.','damage','common',4,{armorShred:.25}),
  c('Weaver','w_lifesteal','Crimson Siphon','Melee hits restore 3% of damage dealt as HP (min 1 HP).','heal','common',4,{meleeLifesteal:.03}),
  c('Weaver','w_fleet_foot','Shadow Stride','+0.34 movement speed and +10% dash/slide agility.','speed','common',4,{speed:.34}),
  c('Weaver','w_exo_weave','Carbon-Weave Plating','+12 max HP and 6% damage reduction.','armor','common',5,{maxHp:12,armor:.06}),
  c('Weaver','w_guard_edge','Deflection Stance','Blocking reduces 12% more damage and costs 20% less guard charge.','armor','common',3,{guardBonus:.12}),
  c('Weaver','w_kill_surge','Momentum Flow','Melee kills grant +15% attack speed and +14% move speed for 2.5s.','speed','common',3,{killRate:.15,killHaste:.14}),
  c('Weaver','w_mark_cut','Hamstring Cut','Melee hits slow foes 22% for 1.5s and mark them for +10% damage taken.','bleed','common',3,{slowHit:.22,vulnMark:.10}),
  c('Weaver','w_execute_cut','Mercy Stroke','+28% melee damage against enemies below 35% HP.','fury','common',3,{executeBonus:.28}),
  c('Weaver','w_boss_duel','Duelist Focus','+22% melee damage against Bosses and Warlords.','fury','common',3,{bossDmg:.22}),
  c('Weaver','w_opener_bleed','Opening Slash','First combo attack deals +28% damage and always applies Bleed.','blade','common',3,{openerBleed:.28}),
  c('Weaver','w_stab_lunge','Piercing Lunge','Stab & thrust attacks gain +25% reach and +25% armor penetration.','blade','common',3,{stabReach:.25,stabShred:.25}),
  c('Weaver','w_reverse_snap','Reverse-Grip Snap','Off-hand reverse slashes gain +22% crit chance and +20% damage.','cyclone','common',3,{reverseCrit:.22,reverseDmg:.20},'dual'),
  c('Weaver','w_stim_fury','Adrenal Stim','Using a med stim grants +25% melee speed and +20% damage for 5s.','heal','common',3,{stimFury:.25}),
  c('Weaver','w_slide_cut','Slide Ambush','Next melee strike after sliding deals +45% damage.','slide','common',3,{riposteBonus:.45}),
  c('Weaver','w_close_ward','Close-Quarters Aegis','Every 4 melee kills restores 6 armor.','armor','common',3,{killArmor:6}),
  c('Weaver','w_heavy_weight','Crushing Momentum','Heavy blades & hammers gain +20% damage and +30% knockback.','damage','common',3,{edge:.20,knockback:.30},'heavy'),
  c('Weaver','w_polearm_reach','Halberd Sweep','Polearms & spears gain +0.40m reach and +20° arc.','blade','common',3,{reachBonus:.40,arcBonus:Math.PI/9},'polearm'),
  c('Weaver','w_katana_draw','Iaijutsu Draw','Katana & long blades gain +40% damage on the first strike after moving 2m.','blade','common',3,{katanaIai:.40},'katana'),

  // --- UNCOMMON (26): Slashing Dash upgrades, Cyclone upgrades, Elemental blades ---
  c('Weaver','w_dash_charge','Slashing Dash: Extra Charge','+1 maximum Slashing Dash charge.','slide','uncommon',3,{dashCharges:1}),
  c('Weaver','w_dash_targets','Slashing Dash: Phantom Cuts','Slashing Dash spawns +2 extra phantom slashes along its wake hitting additional targets.','blade','uncommon',3,{dashExtraTargets:2}),
  c('Weaver','w_dash_bleed','Slashing Dash: Arterial Wake','Slashing Dash inflicts 3 heavy Bleed stacks on every enemy struck.','bleed','uncommon',2,{dashBleed:3}),
  c('Weaver','w_dash_invuln','Slashing Dash: Ghost Frame','Stay invulnerable for +0.35s after finishing Slashing Dash.','dodge','uncommon',2,{dashInvuln:.35}),
  c('Weaver','w_dash_heal','Slashing Dash: Vital Cut','Slashing Dash restores +4 HP per enemy sliced.','heal','uncommon',3,{dashHeal:4}),
  c('Weaver','w_dash_armor','Slashing Dash: Steel Wake','Slashing Dash restores +4 armor when slicing 2 or more foes.','armor','uncommon',3,{dashArmor:4}),
  c('Weaver','w_cyclone_radius','Cyclone: Wide Vortex','+28% 360° Cyclone slash radius and +18% cyclone damage.','cyclone','uncommon',3,{cycloneRadius:.28,cycloneDmg:.18},'dual'),
  c('Weaver','w_cyclone_pull','Cyclone: Vacuum Draw','360° Cyclone slashes pull nearby enemies inward into your blades.','cyclone','uncommon',2,{cyclonePull:1},'dual'),
  c('Weaver','w_combo_ramp','Escalating Rhythm','Each combo stage deals +14% more damage than the previous stage.','cyclone','uncommon',3,{comboEscalate:.14}),
  c('Weaver','w_fire_blade','Thermal Edge','Melee swings ignite enemies for burning fire DoT and +12% damage.','blast','uncommon',3,{burnChance:.45,edge:.12}),
  c('Weaver','w_frost_blade','Cryo-Tempered Blade','Melee hits chill enemies 35% for 2.5s; +15% crit chance vs chilled.','cold','uncommon',3,{cryoChance:.50,cryoCrit:.15}),
  c('Weaver','w_shock_blade','Arc-Conductive Edge','Melee hits shock enemies and arc lightning to +1 nearby target.','chain','uncommon',3,{shockChance:.45,chainCount:1}),
  c('Weaver','w_acid_blade','Venom-Etched Edge','Melee hits inflict corrosive acid melting 35% of armor plating.','zone','uncommon',3,{acidChance:.45,armorShred:.35}),
  c('Weaver','w_void_blade','Rift-Forged Edge','Melee hits pull foes slightly closer and deal +18% damage vs elites.','nova','uncommon',3,{voidPull:.35,eliteDmg:.18}),
  c('Weaver','w_parry_nova','Parry Shockwave','Deflecting an attack unleashes a 3.6m 85-dmg shockwave.','armor','uncommon',2,{parryNova:85}),
  c('Weaver','w_crit_bleed','Lacerating Crits','Critical melee hits apply 2 extra Bleed stacks and restore +3 HP.','bleed','uncommon',2,{bleedChance:.35,critKillHeal:3}),
  c('Weaver','w_stab_shatter','Heartseeker Thrust','Stage 3 forward stab deals +55% damage and ignores 50% armor plating.','blade','uncommon',2,{stabBonus:.55,armorIgnore:.25},'dual'),
  c('Weaver','w_kill_shrapnel','Splintering Takedown','Melee kills occasionally burst short-range steel splinters (scales toward Floor 100).','split','uncommon',3,{shrapnelKill:3}),
  c('Weaver','w_riposte_crit','Counter-Cut Mastery','After sliding or dashing, your next 2 melee strikes have +45% crit chance.','crit','uncommon',2,{riposteCrit:.45}),
  c('Weaver','w_berserk_low','Blood-Frenzy','Below 50% HP, gain +28% melee speed and +25% melee damage.','fury','uncommon',2,{fury:.25,lowHpRate:.28}),
  c('Weaver','w_dash_shock','Slashing Dash: Thunderclap','End of Slashing Dash emits a 3m shockwave dealing 75% weapon damage.','blast','uncommon',2,{dashShockwave:.75}),
  c('Weaver','w_reach_wave','Air-Pressure Edge','+0.35m melee reach and +12% melee speed.','wave','uncommon',3,{reachBonus:.35,tempo:.12}),
  c('Weaver','w_twin_tempo','Synchronized Hands','Dual weapons gain +15% attack speed and +14% off-hand damage.','cyclone','uncommon',3,{tempo:.15,reverseDmg:.14},'dual'),
  c('Weaver','w_cleave_armor','Shatterguard','+40% melee damage against armored/plated enemies.','damage','uncommon',2,{armorShred:.40,unplatedDmg:.10}),
  c('Weaver','w_dodge_haste','Phantom Footwork','Dodging grants +30% melee speed for 2.2s.','dodge','uncommon',2,{dodgeRate:.30}),
  c('Weaver','w_energy_blade','Plasma Overcharge','Energy & laser blades gain +20% damage and +0.30m reach.','energy','uncommon',2,{edge:.20,reachBonus:.30},'energy'),

  // --- RARE (23): Includes 10-LEVEL SLASHING DASH DAMAGE PROGRESSION + PoE Melee Support Gems ---
  c('Weaver','w_dash_dmg','Slashing Dash: Razor Core','Rare Progression (10 Levels): +28% Slashing Dash damage per level (major milestones at LV 5 & LV 10).','blade','rare',10,{dashDmgLevel:1}),
  c('Weaver','w_cyclone_extra','Cyclone: Extra Rotation','Adds +1 extra 360° Cyclone slash rotation to your Stage 4 combo finisher!','cyclone','rare',2,{cycloneSpins:1},'dual'),
  c('Weaver','w_crit_phantom','Phantom Crit-Slash','Critical melee hits trigger an instant phantom follow-up slash (65% dmg).','blade','rare',2,{critPhantomSlash:.65}),
  c('Weaver','w_melee_shockwave','Earthshaker Impact','Every 3rd melee hit triggers a 3.2m ground shockwave for 80% weapon damage.','blast','rare',3,{meleeShockwave:.80}),
  c('Weaver','w_hemorrhage','Hemorrhage Rupture','Enemies reaching 5 Bleed stacks violently erupt for 165% melee damage in 3.2m.','bleed','rare',1,{bleedPop:1.65,bleedChance:.30}),
  c('Weaver','w_afterimage','Afterimage Twin','25% chance on melee attack for a shadow afterimage to repeat the full strike.','dodge','rare',2,{afterimageStrike:.25}),
  c('Weaver','w_dash_reset','Slashing Dash: Blood Reset','Killing an enemy with Slashing Dash immediately refunds 1 charge (2s ICD).','slide','rare',1,{dashResetOnKill:1}),
  c('Weaver','w_finisher_wave','Finisher Tempest','Stage 4 Cyclone releases radial blade waves scaling off Projected Blade Wave tier (+2 waves per rank, max 4).','cyclone','rare',2,{finisherWave:2},'w_blade_wave'),
  c('Weaver','w_chain_blade','Arc-Slash Support','Melee impacts chain lightning to +2 nearby enemies (60% dmg).','chain','rare',3,{chainCount:2,shockChance:.30}),
  c('Weaver','w_burn_wake','Cinder Wake','Melee combos and Slashing Dash leave 3.5s burning fire trails.','zone','rare',2,{burnZone:1,burnChance:.30}),
  c('Weaver','w_frost_wake','Rime Wake','Melee hits and Slashing Dash leave 3.5s frost pools slowing foes 45%.','cold','rare',2,{frostZone:1,cryoChance:.30}),
  c('Weaver','w_shock_wake','Ionized Wake','Melee hits and Slashing Dash leave 3s lightning zones zapping foes.','chain','rare',2,{shockZone:1,shockChance:.30}),
  c('Weaver','w_acid_wake','Venom Wake','Melee kills and Slashing Dash spill 4s corrosive pools shredding armor.','zone','rare',2,{acidZone:1,acidChance:.30}),
  c('Weaver','w_void_wake','Rift Wake','Combo finishers and Slashing Dash tear a 3s Void Zone pulling enemies in.','nova','rare',2,{voidZone:1}),
  c('Weaver','w_thermal_cut','Thermal Sever','Striking chilled foes with fire or burning foes with frost blasts for 125% dmg.','nova','rare',2,{thermalShock:1.25,burnChance:.25,cryoChance:.25}),
  c('Weaver','w_shatter_cut','Glacial Shatter','Killing a chilled foe bursts short-range freezing shards (scales toward Floor 100).','cold','rare',2,{shatterOnKill:4,cryoChance:.25}),
  c('Weaver','w_overload_cut','Storm Sever','Hitting shocked foes triggers 2 extra high-voltage chain arcs.','chain','rare',2,{overloadArc:2,shockChance:.25}),
  c('Weaver','w_crit_nova','Razor Crit Nova','Melee critical hits unleash a 2.8m razor shockwave (65% hit dmg).','nova','rare',2,{critNova:.65}),
  c('Weaver','w_wave_split','Forking Blade Waves','Projected Blade Waves split on first hit into an angled child wave (30% wave dmg; no re-split or bounce).','split','rare',2,{splitCount:1},'w_blade_wave'),
  c('Weaver','w_wave_ricochet','Ricochet Blade Waves','Projected Blade Waves bounce off walls (+1 bounce, max 2; -25% dmg per bounce).','chain','rare',2,{ricochetCount:1},'w_blade_wave'),
  c('Weaver','w_dash_element','Slashing Dash: Elemental Wake','Slashing Dash leaves a continuous burning & chilled trail along the entire path.','zone','rare',2,{dashTrailZone:1,burnZone:1,frostZone:1}),
  c('Weaver','w_vampiric_flow','Vampiric Bladework','+6% melee lifesteal and overhealing converts into up to 25 bonus armor.','heal','rare',2,{meleeLifesteal:.06,overhealArmor:25}),
  c('Weaver','w_unstoppable','Unstoppable Momentum','Take 22% less damage during attacks and Slashing Dash; +18% melee damage.','armor','rare',2,{armor:.10,swingArmor:.22,edge:.18}),

  // --- EPIC (16): Includes 20-TIER PROJECTED BLADE WAVE + High-impact PoE Weaver transformations ---
  c('Weaver','w_blade_wave','Projected Blade Wave','Epic Progression (20 Tiers): Melee swings launch an energy arc starting at 4% weapon dmg (+2% per tier, up to 42% at LV 20; longer reach & faster cadence at high tiers).','wave','epic',20,{bladeWaveLevel:1}),
  c('Weaver','w_epic_whirlwind','Endless Cyclone','+2 extra 360° Cyclone rotations, +35% Cyclone radius, and Vacuum Pull.','cyclone','epic',1,{cycloneSpins:2,cycloneRadius:.35,cyclonePull:1},'dual'),
  c('Weaver','w_epic_waves','Fanned Blade-Wave','Projected Blade Waves fan +1 extra arc (75% dmg per arc; +2 arcs at LV 12+ Blade Wave).','wave','epic',1,{extraProj:1,bladeWaveBonus:.04},'w_blade_wave'),
  c('Weaver','w_epic_crimson','Crimson Tempest','Every strike applies heavy Bleed; Hemorrhage pops chain to nearby foes.','bleed','epic',1,{bleedChance:.80,bleedPower:.45,bleedPop:1.8}),
  c('Weaver','w_epic_phantom','Shadow Legion','50% Afterimage double-strike chance and crits trigger phantom slashes.','dodge','epic',1,{afterimageStrike:.50,critPhantomSlash:.75}),
  c('Weaver','w_epic_dash_storm','Slashing Dash: Blade Storm','Slashing Dash gains +1 charge, +40% width, +4 phantom slashes, and end shockwave.','slide','epic',1,{dashCharges:1,dashWidth:.40,dashExtraTargets:4,dashShockwave:1.0}),
  c('Weaver','w_epic_prism','Prismatic Blades','Attacks cycle Fire, Frost, and Shock with +95% elemental reaction blasts.','nova','epic',1,{burnChance:.50,cryoChance:.50,shockChance:.50,thermalShock:.95}),
  c('Weaver','w_epic_thunder','Thunder-God Stance','Melee strikes chain +3 lightning arcs and spawn ionized zones on crit.','chain','epic',1,{chainCount:3,shockChance:.60,shockZone:1}),
  c('Weaver','w_epic_titan','Titan Cleaver','+0.55m melee reach, +35° arc, and every 2nd strike triggers an Earthshaker shockwave.','blade','epic',1,{reachBonus:.55,arcBonus:Math.PI/5,meleeShockwave:1.1}),
  c('Weaver','w_epic_executioner','Reaper Protocol','Execute non-boss foes below 22% HP instantly and restore +10 HP + 1 Dash charge.','fury','epic',1,{executeBonus:.50,executeCull:.22,heal:4}),
  c('Weaver','w_epic_parry','Mirror-Edge Fortress','Deflecting sends a 160-dmg nova and grants 2s of guaranteed critical hits.','armor','epic',1,{parryNova:160,guardBonus:.20}),
  c('Weaver','w_epic_stab','Lance of Ruin','Stage 3 forward stab deals +100% damage, +45% reach, and shatters 60% armor.','blade','epic',1,{stabBonus:1.0,stabReach:.45,armorShred:.60},'dual'),
  c('Weaver','w_epic_vortex','Singularity Slash','Combo finishers tear open a huge Void Zone dragging enemies in and crushing them.','zone','epic',1,{voidZone:2,cyclonePull:1,critNova:.8}),
  c('Weaver','w_epic_tempo','Hyper-Kinetic Arms','+35% melee attack speed and +0.45 move speed.','rate','epic',1,{tempo:.35,speed:.45}),
  c('Weaver','w_epic_shatter','Winter Reaper','All hits chill; killing chilled foes explodes freezing shards + frost pools.','cold','epic',1,{cryoChance:.80,shatterOnKill:6,frostZone:1,critMult:.35}),
  c('Weaver','w_epic_immortal','Blood-Weave Exo','+40 max HP, +8% melee lifesteal, and +12% flat damage reduction.','heart','epic',1,{maxHp:40,meleeLifesteal:.08,armor:.12}),

  // --- LEGENDARY (8): Build-defining Weaver engines ---
  c('Weaver','w_leg_cyclone','Eye of the Hurricane','Stage 4 Cyclone spins 5 times, pulls foes in, and releases radial blade waves when Projected Blade Wave is unlocked, +30 max HP.','cyclone','legendary',1,{cycloneSpins:3,cycloneRadius:.45,cyclonePull:1,finisherWave:2,maxHp:30},'dual'),
  c('Weaver','w_leg_dash','Phantom Blinkmaster','Slashing Dash gains +2 charges, +60% damage, +50% distance, +45% width, and resets on kill +8% damage reduction.','slide','legendary',1,{dashCharges:2,dashDmgBonus:.60,dashDist:.50,dashWidth:.45,dashResetOnKill:1,armor:.08}),
  c('Weaver','w_leg_waves','Sword-Saint Projections','+3 Projected Blade Wave tiers, +1 wave pierce, and +1 wall bounce (bounded by endgame caps) +25 max HP.','wave','legendary',1,{bladeWaveLevel:3,pierceCount:1,ricochetCount:1,maxHp:25},'w_blade_wave'),
  c('Weaver','w_leg_bloodgod','Lord of Hemorrhage','Guaranteed Bleed on every strike, +80% Bleed power, 220% Hemorrhage pops, and +8% lifesteal.','bleed','legendary',1,{bleedChance:1.0,bleedPower:.80,bleedPop:2.2,meleeLifesteal:.08}),
  c('Weaver','w_leg_shadow','Mirror-Twin Weaver','75% Afterimage repeat strike, +30% attack speed, and crits spawn phantom slashes + novas +4% melee lifesteal.','dodge','legendary',1,{afterimageStrike:.75,tempo:.30,critPhantomSlash:.90,critNova:.80,meleeLifesteal:.04}),
  c('Weaver','w_leg_storm','Tempest Ronin','Hits chain 4 lightning arcs, trigger Thermal Shocks, and leave Shock & Fire wakes +25 max HP.','chain','legendary',1,{chainCount:4,burnZone:1,shockZone:1,thermalShock:1.4,shockChance:.75,burnChance:.75,maxHp:25}),
  c('Weaver','w_leg_crit','Zero-Gap Assassin','+35% crit chance, +110% crit damage, +0.45m reach, and guaranteed crit after dash/slide +8% damage reduction.','crit','legendary',1,{crit:.35,critMult:1.1,reachBonus:.45,riposteCrit:1.0,armor:.08}),
  c('Weaver','w_leg_quake','Cataclysm Blade','Every melee hit triggers a 3.4m seismic shockwave + Void Pull and ignores 60% armor +30 max HP.','blast','legendary',1,{meleeShockwave:1.25,voidZone:1,armorIgnore:.60,maxHp:30}),

  // --- MYTHIC (4): Capstone Weaver ascensions ---
  c('Weaver','w_myt_eclipse','Eclipse Sovereign','+45% melee damage, +35% melee speed, +0.55m reach, +2 Cyclone spins, and +8% Projected Blade Wave scaling +40 max HP.','blade','mythic',1,{edge:.45,tempo:.35,reachBonus:.55,cycloneSpins:2,bladeWaveBonus:.08,maxHp:40}),
  c('Weaver','w_myt_flash','Flash-Step God','Slashing Dash deals +80% damage, +2 charges, 40% faster cooldown, resets on kill, and leaves elemental wakes, +30 max HP.','slide','mythic',1,{dashDmgBonus:.8,dashCharges:2,dashCdScale:-.40,dashResetOnKill:1,dashExtraTargets:4,dashTrailZone:1,burnZone:1,frostZone:1,maxHp:30}),
  c('Weaver','w_myt_hemorrhage','Scarlet Singularity','Every hit inflicts Bleed + Void Pull, Hemorrhage pops for 200% dmg, and crits spawn phantom slashes + novas, +5% melee lifesteal.','bleed','mythic',1,{bleedChance:1.0,bleedPower:1.0,bleedPop:2.0,voidZone:2,critPhantomSlash:1.0,critNova:1.1,meleeLifesteal:.05}),
  c('Weaver','w_myt_astral','Astral Blademaster','80% Afterimage twin-strike, +35% crit, +4 chains, and all elemental ground wakes active +10% damage reduction.','nova','mythic',1,{afterimageStrike:.80,crit:.35,chainCount:4,burnZone:1,frostZone:1,shockZone:1,thermalShock:1.6,armor:.10})
]

const ALL=[...GUNNER,...MAGE,...WEAVER]
export const classCards=Object.fromEntries(ALL.map(card=>[card.id,card]))
export const classCardsByRole={
  Gunner:GUNNER.map(x=>x.id),
  Mage:MAGE.map(x=>x.id),
  Weaver:WEAVER.map(x=>x.id)
}

// Strict compatibility predicate: checks class, equipped weapons/forms, and card prerequisites.
export function weaponTagsFor(run){
  const tags=new Set()
  for(const id of run?.guns||[]){
    const w=gear[id]
    if(!w)continue
    if(w.blast)tags.add('launcher')
    if(w.family===2||w.count>1||/shotgun|scatter/i.test(w.type||''))tags.add('shotgun')
    if(w.type==='Pistol'||w.model===0)tags.add('pistol')
    if(w.type==='SMG'||w.type==='Assault rifle'||w.type==='LMG')tags.add('auto')
    if(w.type==='Rifle'||w.type==='Sniper'||w.type==='Marksman'||w.type==='Rail')tags.add('sniper')
    if(w.energy||w.blade===6||/laser|plasma|pulse|ion|rail|arc/i.test(w.name||''))tags.add('energy')
    if(w.melee){
      const bk=w.blade||w.kind
      if(bk===4||/dual|twin|kukri|kama/i.test(w.name||''))tags.add('dual')
      if(bk===3||/machete|hammer|axe|cleaver|greatsword/i.test(w.name||''))tags.add('heavy')
      if(bk===5||/katana|blade|saber|sword/i.test(w.name||''))tags.add('katana')
      if(/spear|halberd|glaive|lance|polearm|pike|naginata|scythe/i.test(w.name||''))tags.add('polearm')
    }
    if(w.cast){
      if(w.shape===1||w.shape===6)tags.add('orb')
      if(w.shape===0||w.shape===8)tags.add('beam')
      if(w.shape===9)tags.add('satellite')
      if(w.shape===5||w.shape===4)tags.add('zap')
      if(w.shape===7||w.shape===3||w.shape===2)tags.add('quake')
    }
  }
  return tags
}

export function cardCompatible(id,run,tags=null){
  const card=classCards[id]
  if(!card)return false
  if(card.role!==roleOf(run))return false
  if((run.buffs?.[id]||0)>=card.max)return false
  if(!card.req)return true
  // Prerequisite can be either another card ID or a weapon/form tag.
  if(classCards[card.req])return (run.buffs?.[card.req]||0)>0
  const t=tags||weaponTagsFor(run)
  return t.has(card.req)
}

export function applyClassCardStats(run,s){
  const b=run?.buffs||{}
  const role=roleOf(run)
  // Initialize PoE combat stat container with clean defaults
  const cStats={
    extraProj:0,splitCount:0,forkCount:0,chainCount:0,ricochetCount:0,ricochetBonus:0,
    pierceCount:0,homingStrength:0,projSpeed:1,projRange:1,
    shrapnelKill:0,explosiveChance:0,explosiveRadius:0,explosiveDmg:0,
    microMissile:0,critNova:0,echoCast:0,critMult:1.6,
    bleedChance:0,bleedPower:0,bleedPop:0,
    burnChance:0,cryoChance:0,cryoCrit:0,shockChance:0,shockVuln:0,acidChance:0,voidPull:0,
    burnZone:0,frostZone:0,shockZone:0,acidZone:0,voidZone:0,
    thermalShock:0,shatterOnKill:0,overloadArc:0,
    armorShred:0,armorIgnore:0,vulnMark:0,executeBonus:0,executeCull:0,
    pointBlank:0,longshot:0,unplatedDmg:0,bossDmg:0,eliteDmg:0,steadyDmg:0,rampDmg:0,
    knockback:0,slowHit:0,
    // Gunner-specific
    firstShotBonus:0,lastShotNova:0,clipRefund:0,critRefund:0,slideReload:0,reloadNova:0,reloadHaste:0,
    focusCrit:0,focusCritMult:0,focusRate:0,focusDamage:0,focusAutoReload:0,focusKillExtend:0,
    focusKillMag:0,focusStunPulse:0,focusRegen:0,focusSingularity:0,focusShield:0,
    burstEvery:0,railCharge:0,swapSurge:0,dodgeCounterShot:0,spoolUp:0,lowMagFury:0,
    ammoYield:0,reserveBonus:0,shotgunChoke:0,stimHeal:0,stimHaste:0,killArmor:0,killHaste:0,killRate:0,critKillHeal:0,
    // Mage-specific (Exosuit Energy + Force Blast 10-level progression)
    maxEnergy:100,energyRegen:24,energyCostScale:1,energyDelayScale:1,
    killEnergy:0,critEnergy:0,slideEnergy:0,highEnergyDmg:0,lowEnergyCrit:0,
    stimEnergy:0,stimShield:0,ventNova:0,spendToShield:0,shieldCast:0,archmageScale:0,
    shieldRegen:1,shieldThorns:0,shieldNova:0,shieldLeech:0,shieldedDmg:0,extraTargets:0,
    forceDmgLevel:0,forceDmgBonus:0,forceRadius:1,forceRange:1,forceCdScale:1,forceCharges:0,
    forceExtraWaves:0,forcePull:0,forceBurn:0,forceFreeze:0,forceShock:0,
    forceShieldRestore:0,forceEnergyRefund:0,forceKillReset:0,
    // Weaver-specific (Slashing Dash 10-level progression + Dual Saber & Combo mastery)
    dashDmgLevel:0,dashDmgBonus:0,dashDist:1,dashWidth:1,dashCdScale:1,dashCharges:0,
    dashExtraTargets:0,dashResetOnKill:0,dashBleed:0,dashShockwave:0,dashInvuln:0,
    dashTrailZone:0,dashHeal:0,dashArmor:0,
    cycloneSpins:0,cycloneRadius:1,cycloneDmg:0,cyclonePull:0,finisherWave:0,
    stabReach:0,stabShred:0,stabBonus:0,reverseCrit:0,reverseDmg:0,openerBleed:0,
    comboWindow:0,comboEscalate:0,
    bladeWave:0,bladeWaveLevel:0,bladeWaveBonus:0,critPhantomSlash:0,meleeShockwave:0,afterimageStrike:0,
    meleeLifesteal:0,overhealArmor:0,parryNova:0,guardBonus:0,riposteBonus:0,riposteCrit:0,
    lowHpRate:0,dodgeRate:0,stimFury:0,swingArmor:0,katanaIai:0
  }

  let shieldAdd=0,areaAdd=0,energyRegenMult=0
  for(const [id,stacks] of Object.entries(b)){
    const card=classCards[id]
    if(!card||!stacks)continue
    const e=card.eff
    for(const [k,v] of Object.entries(e)){
      const val=v*stacks
      switch(k){
        case 'dmg':s.damage+=val;break
        case 'rate':s.rate+=val;break
        case 'reload':s.reload+=val;break
        case 'mag':s.mag+=val;break
        case 'crit':s.crit+=val;break
        case 'armor':s.armor+=val;break
        case 'maxHp':s.maxHp+=val;break
        case 'speed':s.speed+=val;break
        case 'focus':s.focus+=val;break
        case 'refund':s.refund+=val;break
        case 'rush':s.rush+=val;break
        case 'fury':s.fury+=val;break
        case 'heal':s.heal+=val;break
        case 'pierce':s.pierce+=val*10;break
        case 'precision':s.precision=Math.max(.2,s.precision+val);break
        case 'handling':s.handling=Math.max(.25,s.handling+val);break
        case 'blastScale':s.blastScale+=val;break
        case 'edge':s.edge+=val;break
        case 'tempo':s.tempo+=val;break
        case 'reachBonus':s.reachBonus+=val;break
        case 'arcBonus':s.arcBonus+=val;break
        case 'shieldMax':shieldAdd+=val;break
        case 'castArea':areaAdd+=val;break
        case 'energyRegen':energyRegenMult+=val;break
        case 'burstEvery':
        case 'microMissile':
          cStats[k]=cStats[k]?Math.min(cStats[k],v):v
          break
        case 'energyCostScale':
        case 'energyDelayScale':
        case 'forceCdScale':
        case 'dashCdScale':
          cStats[k]=Math.max(.25,cStats[k]+val)
          break
        default:
          if(Object.hasOwn(cStats,k))cStats[k]+=val
      }
    }
  }

  // Apply 10-level Rare ability progression milestones (LV 5 = +35% bonus, LV 10 = +75% bonus)
  const fLv=Math.min(10,cStats.forceDmgLevel)
  cStats.forceDmgScale=1+fLv*.28+(fLv>=5?.35:0)+(fLv>=10?.75:0)+cStats.forceDmgBonus
  const dLv=Math.min(10,cStats.dashDmgLevel)
  cStats.dashDmgScale=1+dLv*.28+(dLv>=5?.35:0)+(dLv>=10?.75:0)+cStats.dashDmgBonus

  // Apply 20-tier Epic Projected Blade Wave progression: very low (4%) at LV 1 -> medium (42%) at LV 20 (capped <= 52%)
  const bwLv=Math.min(23,cStats.bladeWaveLevel)
  cStats.bladeWave=bwLv>0?Math.min(.52,.04+(bwLv-1)*.02+cStats.bladeWaveBonus):0

  cStats.energyRegen=24*(1+energyRegenMult)
  if(role==='Mage'){
    s.shield=(s.shield||0)+shieldAdd
    s.area=(s.area||1)+areaAdd
    s.maxEnergy=Math.round(cStats.maxEnergy)
    s.energyRegen=cStats.energyRegen
    s.energyCostScale=cStats.energyCostScale
    s.energyDelay=.55*cStats.energyDelayScale
  }
  s.c=cStats
  return s
}
