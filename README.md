# Crossbow-canyon-
It about towel defense

## Flop Lab (ragdoll sandbox)

`flop-lab/index.html` is a browser physics sandbox with wobbly, segmented people. It runs on phones and computers, and it needs an internet connection because it loads three.js and cannon-es from a CDN.

The people's 3D models are in `flop-lab/models/`, so serve the `flop-lab` folder from a web server (for example `python3 -m http.server` inside it) and open `index.html` from there. If you open the file straight from disk, the browser won't load the models, and the game uses its simpler built-in people instead.

### Playing

- **Nothing can hurt you.** You feel no pain, never fall, never bleed or bruise and never get knocked out, whatever hits you: punches, bullets, blades, bombs, cars, the train, a fall from any height, the desert's snakes and cacti, sharks or the deep sea.
  - Things still push you: a fast car or the train shoves you along, and the launch pad still throws you, but you stay on your feet and land standing. A bomb at your feet barely shakes the picture.
  - Someone who punches you finds it's like hitting a rock, and a shark that bites you breaks a tooth.
  - You never run out of breath or stamina. The Fall button still works, because that one is up to you.
  - **Menu > Can't get hurt** turns it off, and then everything below about you getting hurt or knocked down applies. Your choice is remembered.
- **X-ray slow motion.** Land a hard punch, kick, shot, cut or car hit and time almost stops. The view goes in close from the side, the person turns see-through, and you see inside them: a full skeleton with teeth, brain, eyes, heart (beating), lungs, liver, stomach, intestines, kidneys, bladder and the main blood vessels, all moving with their body.
  - The bone you hit breaks right there, in real pieces: a jab cracks it, a punch, kick or bullet breaks it, and a shotgun, a car or a second hit on the same bone shatters it. The skull cracks along its plates, the jaw loses teeth, ribs snap next to each other, arm and leg bones break and bend at the joint.
  - A bullet flies in with its trail, goes through and comes out the other side. It breaks what it meets on the way (breastbone, then the backbone behind it), and the soft organs swell out from its path.
  - The name of the bone, what happened to it and any organ hit stand next to it with a line to the spot.
  - It lasts about 2 to 3 seconds. **Skip** (or Esc) ends it early. After one, hits play normally for about 6 seconds, and lighter hits don't always start it.
  - **Menu > X-ray slow motion** switches between On, Every hit and Off. Your choice is remembered.
  - Broken bones stay broken: you see them again in the next X-ray, and the scanner lists them. They mend when that part of the body has healed, or with Revive.
  - Children and animals never get hurt, so they are never shown this way.
- You play as the kid in the blue hoodie, blue cap and backpack. Move with WASD or the on-screen stick on phones. Drag to look around, and pinch or scroll to zoom.
  - Moving is quick and direct, like a classic block-building game hero:
    - You jog at 5.9 m/s and sprint at about 8.6 m/s with Run (or Shift).
    - You reach full speed and stop in about a tenth of a second, and turn to face a new way in about a sixth of a second.
    - On stairs and ramps you walk straight. A swinging leg used to flip over there for a moment and throw the hips sideways, off the edge; now the knee always bends the way the walk does. This goes for everybody.
    - Your footsteps are heard: one for each foot as it comes down, faster when you sprint, quieter when you crouch, and different on grass, street, shop floor, wood and metal. Jumping and landing sound like shoes, not a beep.
    - Sounds fade with distance (nothing past 90 m; bangs and horns carry 300 m), long ones play to their end, and many at once are pressed together so they don't crackle. The sound comes back by itself after a call or a locked phone.
    - Only sprinting uses stamina; jogging never tires you.
  - **Jumping:**
    - The jump goes about 1.3 m up and lasts about 0.6 s, with no stamina cost.
    - You steer in the air almost as well as on the ground.
    - You can still jump for a moment after running off an edge, and a jump pressed just before landing still happens.
    - A fall hurts or knocks you down from the same height as before.
  - **In a fist fight** your footwork stays at the old careful pace.
  - **Bumping into things:** on your feet, running or jumping into a wall just stops you. People you run into fall over but are never knocked out by it.
  - **The camera** keeps right up with you instead of trailing behind, and rises gently with a jump.
  - **Trees:** leaves and trunks between the camera and you thin out so they never hide you, and leaves right in front of the camera vanish.
  - Every button answers the moment a finger lands on it, so you can tap Run, Jump, Crouch, Aim or any other button while one thumb is on the stick, on Shoot or dragging the view. (A phone only sends a normal tap while no other finger is on the screen, which is why buttons used to ignore you while you walked or shot.)
- **The buttons** are dark, see-through circles with thin silver rings and white icons; the coloured ones glow. They change with what you hold, in about a fifth of a second, without stopping you.
  - **Top left**, in this order: **Menu** (purple: reset the yard, unlock every tool, blood and gore on or off, full screen, how to play), **Chat** (orange: type to whoever you face), **Scan** (green: the body scanner), **Revive** (pink: stand everyone back up, whole again), **Shop** (purple, with a cart and a gun: every weapon and tool; a red number on it counts new ones you've unlocked) and the **mic** (blue: hold it and speak to people). See [Talking to people](#talking-to-people).
  - **Top middle:** the next tool to unlock, with a gold cup, its name, how many KOs you have of how many it needs, and a green bar that fills up.
  - **Top right:** **Settings** (the gear), **Sound** on or off, and the **minimap**. The minimap turns with you, shows about 110 m round you (roads, buildings, the lab, the gas station, cars, and your marker with how far it is) and has a little N on its rim for north. Tap it to open the whole map.
  - **Bottom left:** the stick, with View (first person or behind you) and Fall (go limp) above it.
  - **With empty hands:** a big **Push** button at the bottom right, with **Jump**, **Crouch**, **Grab** and **Use** round it, and **Run** beside the stick. To take a weapon out, tap the purple **Shop** at the top left and pick one.
    - **Use** changes with what's around you. It says Sit next to a free bench or chair, Stand while sitting, Drop while carrying, Open or Close by the door, Punch by the punching bag, and Punch with empty hands when someone is right in front of you. Otherwise it uses your current tool on whoever or whatever is in front of you.
    - **Grab** picks up whatever is in front of you (a barrel, chair, ball, rock or another person) and becomes **Throw** while you carry it. Heavy crates are too heavy to lift; push them instead.
    - **Push** shoves whoever is in front of you.
  - **With a gun:** a big **Shoot** button, with **Aim**, **Jump**, **Crouch**, **Reload** and an orange **Run** round it. **With a blade:** a big **Attack** button with the blade's skill in Aim's place. **With another tool** (the cannon, a bomb and so on) the big button uses it.
  - **The weapon bar** at the bottom middle shows what you have, with the rounds left under each gun (12 / 12). The one in your hands has a glowing yellow border. Tap one to take it; the arrows at its ends show the rest. **Unequip** (the white hand) lowers the weapon and leaves your hands empty.
  - **In a fist fight** the big button is **Punch**, with **Block**, **Kick** and **Takedown** round it.
  - **View** blends smoothly between first person and the camera behind you. The camera pulls in when a wall gets in the way.
  - In first person the view stays steady as you walk and run: it no longer bobs up and down with each step.
  - **Settings:** **Button size** (80 to 130%), **See-through buttons**, **Vibration** (a short buzz under your thumb, on phones that can), **Move the buttons** (drag the stick, the action buttons or the weapon bar where your thumbs like them, then tap Done) and **Put the buttons back**. These are kept in the browser.
  - Drag anywhere that isn't a button to look round. A drag that starts on a button never turns the view. The buttons keep inside the screen's safe edges and never overlap, on phones held either way, tablets and computers.
- **The map** (tap the minimap, or N; it's in the driving row too) shows the whole world from above, with the town and the stadium at the top, the way you face when you start:
  - The plaza and its things, the park, the railway, the town's streets and every building (darker the taller it is), the gas station, the research lab, the stadium road and the stadium with its stands, pitch and car parks.
  - A blue arrow shows where you are and which way you look (or which way your car points). The cars are drawn in red; people and animals show up as dots when you zoom in.
  - Drag to move it, pinch or scroll to zoom, the target button to come back to yourself and ALL to see everything at once. The box at the top says where you are.
  - Tap anywhere to set a marker. A tall red beam then stands there in the world, showing through buildings, and the minimap shows how far it is. It goes away when you get there, or when you tap the marker on the map. Escape or N closes the map.
  - The game keeps going while the map is open, but the 3D view isn't drawn behind it, which saves a phone's battery.
- The game fills the screen on any phone, tablet or computer. The buttons, stick and bars scale with the screen: smaller on phones (about three quarters of their size on a phone held sideways), as before on tablets and laptops, a little larger on big monitors. On very low screens (a phone held sideways with the browser's bars showing), the view and lie-down buttons sit in a row beside Crouch, and they step aside while you talk or type. On a tall, narrow screen the camera keeps a wider view across. **Full screen** in the Menu hides the browser's bars where the browser and the page's frame allow it; iPhones don't, so it isn't offered there.
- The tools: Grab, Smack, Spawn, Cannon, Anvil, Bomb, Rocket, Balloon, Knife, Pistol, Shotgun, Sword. Pick one in the Shop or on the weapon bar (or press T). Tap a person or a prop to use it there, or press the big button to use it on what's ahead.
- Knock people out (KO) to unlock the bigger tools. The bar at the top shows the next tool and how many KOs it needs. Your KO count is saved in the browser.
- Four weapons are free from the start: **Knife**, **Pistol**, **Shotgun** and **Sword**. You hold the one you pick in your hand, in third and first person.
  - Tap where to hit or shoot, or press Use to aim at whoever is ahead. In first person you aim with the crosshair.
  - The knife slashes whatever is just in front of you, going for the exact part you tap (you lunge a little for it). It's a combat knife with a saw-backed, clip-pointed blade, a short guard and a ridged black grip. From behind you hold it up ready in your right fist, blade up, with your left fist raised beside it. The pistol fires one bullet at a time (12 to a magazine) and the shotgun a spread of pellets (6 shells) that pushes hard up close. Both reload by themselves when empty, or tap **Reload**; the weapon bar shows the rounds left out of a full load (8 / 12).
  - Picking up a gun, the knife or the sword takes you into first person, the way a shooter game looks, and putting it down takes you back to the view you had. (View still switches either way while you hold it.)
    - The gun is drawn big at the lower right in both gloved hands, with your sleeves: the pistol held two-handed, the shotgun with one hand on its grip and the other under the pump. It's drawn over the yard, so it never pokes into a wall you stand against, and it's lit by the same sun, from wherever it is as you turn, darker in shade.
    - It sways a little behind as you look round, bobs with your steps, drops low while you run, and rises from below as you pick it up. Each shot kicks it back and lifts the view a touch; the pistol's slide blows back and flicks out a brass case, and stays back when it's empty, and the shotgun works its pump after each blast and throws out a red shell.
    - When it's empty it reloads by itself, and reloading tips the gun over: the pistol drops its magazine and the other hand pushes a new one in (and racks the slide if it was empty); the shotgun rolls to show its loading port and your hand feeds the shells in one at a time. On a computer, H reloads before it's empty.
    - With a gun the big button is **Shoot**, with a bullet on it: hold it to keep firing, and slide your thumb while holding it to turn. With the knife or the sword it's **Attack**, with a fist on it like Punch, and the blade's skill sits beside it in Aim's place. Grab and Push come back when you put the weapon away (their keys work all the time).
    - **Aim** raises the sights to your eye: tap it once to aim and again to lower the gun. It lights up yellow while you aim. The view eases in over about a third of a second, turning and walking slow down, and the shots go much tighter. Aiming from the view behind goes into first person and back out after. On a computer, hold the right mouse button to aim.
    - The crosshair becomes four ticks that open out as the shots spread (after each shot, on the move, in the air) and close again; the shotgun's adds a ring the size of its spread. A hit on someone flashes a cross on it, red if it put them down.
    - The guns are built part by part: the pistol with its slide, sights with glowing dots, ejection port, trigger guard and magazine; the shotgun with its receiver, ribbed barrel and glowing bead, magazine tube, ridged pump on its bars, pistol grip and stock with a rubber pad.
    - Both have a dark gunmetal and black finish with glowing lines: cyan on the pistol (along each side of the slide, the frame and the grip, and its sights), orange on the shotgun (bands round the muzzle and the pump, lines down the receiver, the grip and the stock).
    - Each gun has an aura in its colour (the knife and the sword have one too): a halo round its outline that flickers upward like flame, and sparks that drift up off it. It flares and throws more sparks each time you fire. You see it in first person and on the gun in your hand from behind.
  - Each bullet is a real ray that stops at the first thing in its way and pushes it. Hits make people flinch, stagger, fall or get knocked out. Gunshots send everyone nearby running.
  - Shoot or cut someone and they drop where they stand: the legs give way, they go down on their knees and then flat, and they lie there moaning for about three seconds (a bit less after a cut). Whatever they were doing stops, a fist fight included. Shoot them again while they're down and they stay down. Your fists don't do this: a punch still starts a fight.
  - Then they get up slowly, say something like "Ow... it hurts..." or "Stay away from me...", and stagger off away from you at a hurt walk (about 1.5 m/s, never a run). For the next twenty seconds or so they can't run from anything, even another gunshot.
  - Anyone shot or cut anywhere but a leg presses a hand to where it went in and goes slowly for about half a minute, moaning now and then: both hands on the stomach, bent over it; a hand on the chest, the hips or the side of the head; a hurt arm held in across the body with the other hand round it. The scanner shows it as "Shot in the stomach" with the seconds left. Revive takes it away.
  - A bullet through the heart (a little left of the middle of the chest) kills them on the spot, from the front or the back, and the scanner says "Shot in the heart". One that misses it only hurts. With blood and gore off it knocks them out cold instead.
  - Shoot someone in one leg and, once they're back up, they hobble on it: short quick steps on the hurt leg, a hop on the good one, a hand pressed to the wound, and no sprinting.
  - Shoot both legs and they go down with a scream, then drag themselves away from you on their arms, glancing back and calling for help or begging you to stay away. They crawl slowly, turn away from walls, and a hit or a shove knocks them flat again. Once one leg heals (about 40 seconds after a pistol shot in each) they get up and hobble; Revive stands them up at once. This works with blood and gore on or off.
  - Bullets leave holes in props and scenery, wood splinters, and a crate breaks into planks after a few cuts or shots.
- The **Sword** is a two-handed longsword with a steel blade, a curved crossguard, a leather grip and a round pommel.
  - From behind you hold it in both hands in a raised guard, the blade up and leaning forward. In first person you hold it in your right hand like the knife (below).
  - It reaches further than the knife (about 2 m) and you step in when someone is just out of reach. It hits harder: it takes off a tapped arm, leg or head like the knife, cuts deeper, and shoves people back.
- With either blade, the knife or the sword, the big button is **Attack**. Tap it to swing once, or hold it (or E) to keep swinging. Each swing winds up over one shoulder and cuts down across the other, the next one from the other side, with an arc in the blade's colour (and a whoosh with the sword).
- **At gunpoint.** Point a gun at someone (aim at their body, from up to about 22 m away, with no wall between you) and they react like a real person would:
  - They stop what they're doing, turn to face you and put both hands up, shaking a little. Anyone sitting down gets up first.
  - They beg, every few seconds, in their own way: "Don't shoot! Don't shoot!", "I'm not armed! I swear!", "What did I do?!", "Okay, okay! Put that down!", "Easy there, pal! Eyes up here."
  - Nervous people can't stand it for long and make a run for it after about five seconds.
  - Take the gun off them and they lower their hands and say something ("Phew... thank you!", "Get that thing away from me!"). Most run away from you; the rest stay where they are, shaken.
  - Police and stadium security don't put their hands up: they tell you to drop the weapon. Children run back to their family.
  - The gas station attendant keeps their own robbery reaction (below).
- In first person each blade is held up close, like in a first-person fighting game:
  - Your right hand grips it at the lower right of the screen, the knife reaching in toward the middle of the view and the sword leaning up across it, and your left hand is up, open, at the lower left. Both forearms come up from below the screen.
  - It sways as you look round, bobs as you walk, and when you run the hands drop and pump with your steps.
  - Attack sweeps it across the view: the knife slashes from right to left and back again; the sword cuts down across from over one shoulder, then the other. A streak in the blade's glow colour trails the cut.
  - When it lands, the blade jars on them for a moment and the view gives a small jolt. The person you hit flashes white and the damage pops up over them in big numbers, gold when the blow killed them or took a part off.
  - Dash thrusts the knife straight out ahead; Spin holds the sword out level as you whirl.
  - The camera keeps up with your head when you move fast, so a run or a dash never leaves you looking at your own shoulders.
  - Like the guns, each blade has an aura: violet on the knife, gold on the sword. A halo licks up its outline like flame and small sparks drift off it, a shower of them as it swings. Its swing arcs, the Spin and the Dash are tinted the same colour.
- Each blade has its own **skill**: the round orange button next to Attack, or B. The button shows the skill of the blade in your hand; after using it, it darkens and counts down the seconds until it is ready again. Each blade keeps its own count, so using one doesn't hold up the other.
  - **Sword: Spin.** You turn a full circle with the blade out at waist height and cut everyone around you, up to a little over 2 m away, who all fall down. Someone already lying on the ground is under the blade. Ready again after 5 seconds.
  - **Knife: Dash.** You dart about 4 m forward in a third of a second with the knife thrust out ahead, at whoever is standing in front of you (in first person, straight where you look), and slash everyone you pass: each is cut where the blade meets them (with gore on, an arm, a leg or the head can come off) and thrown aside, and about half of them fall. You go through people rather than crash into them, and stop short of a wall. Ready again after 4 seconds.
- **Blood and gore** (on by default; switch it off in the Menu). It is cartoon-style: the blood is green, with no bones or insides.
  - Other people can die for good: when the head, chest or stomach has nothing left, when the whole body is badly hurt, or when they bleed out. A dead person stays down, their heart stops on the scanner, and the KO still counts.
  - The knife takes off any arm, forearm, leg, foot or the head it hits in one slash, with everything further out (an arm takes the forearm with it). Tap the part you want. Someone lying down or crawling can be cut too.
  - People come apart piece by piece. A piece that is already off can be cut again at its next joint: a cut-off arm at the elbow; a leg at the knee, then the shin at the ankle. Each new piece gets green caps on both ends and can be grabbed and thrown on its own.
  - The body can be cut in half. A blow on the chest or stomach only wounds it at first, but once that part is worn down the next blow cuts straight through, at the waist or below the ribs, and they die. The sword does it on the second blow; the knife takes four or five. The top half can then be cut up too: its head, its arms, or through the middle again. The scanner lists them as "Cut in half" and "Cut up", and Revive puts every piece back together.
  - A hard hit from an explosion on an arm, leg, foot or the head that has nothing left takes it off at the joint in the same way. Bullets never take parts off: a shot person drops whole.
  - Losing the head kills at once. Losing an arm, leg or foot does not: they scream and get away from you. Without an arm they run off holding the stump with the other hand and keep well away from you; without a leg they can only crawl.
  - The stump keeps bleeding, and they get weaker and slower as the blood goes. A whole arm or leg leaves them under half a minute, a forearm or shin about 40 seconds, a foot about a minute; losing more is quicker. Then they collapse, and die a few seconds later. The scanner shows how long they have; Revive saves them. The cut-off piece is a loose thing you can grab, carry and throw, and both cut ends get a plain green cap. Bumps and falls never take parts off.
  - One bullet to the brain kills on the spot. A shot to an eye is different: about four times in ten they live through it and are only knocked out.
  - Every bullet leaves a hole on the person's body or clothes where it hit, and the knife leaves a cut: along the swing on the body, mostly along the limb on an arm or leg. Blood runs down from each hole and cut, and drips off the end. They move with the body, go away once a living person's part has healed, and Revive clears them all.
  - Too much: set a bomb or a rocket off right against someone and the whole body bursts apart, every part flying off on its own; a blast can pop a head too. Guns never pop or burst anyone, however many times you shoot: the body stays whole where it fell. The knife cuts but never pops or bursts anyone.
  - Hits spray green drops that leave splats where they land, wounded people drip as they run off, cut ends bleed for a few seconds, and a pool spreads slowly under anyone dead.
  - Splats and pools lie flat on what they land on: the ground, a step, a bench or a table top. They stay off walls and steep slopes, shrink where they would hang over an edge, and a pool spreads only as far as the top it is on.
  - Revive (R) puts every part back and stands everyone up whole. You never die or lose parts yourself; you only get knocked out.
  - With it off, weapons and other tools only knock people out, as before, and the blood is cleared.
- Keys: E use, G grab and throw, F push, X fall, C view, Ctrl crouch, Shift run, Space jump, V scan, R revive everyone, 1–9, 0, - and = tools (= is the sword), B the knife's or sword's skill, H reload a gun, right mouse button aim, T tools, L lab, Q and Z turn the camera.

### The people

- Each person is a ragdoll of 14 rigid parts (head, chest, stomach, hips, upper arms, forearms, thighs, shins and feet). Every part has its own collider and weight, and the joints have real limits: knees and elbows only bend one way.
- On their feet they move like a normal game character. They play a real walk, run and idle animation, blended by speed, and the body faces the way it moves. Your character answers the stick and keys straight away: it gets up to speed in about a third of a second, stops in a fifth, and turns on the spot. Jumping tucks the legs, crouching bends the knees, and pushing or carrying moves the arms.
  - The walk and run come from motion capture: the animations Meshy made with each rigged model. `flop-lab/tools/anim.mjs` bakes them onto the 14 parts (`node anim.mjs walk.glb run.glb > clips.json`).
  - The feet are placed on the ground under them, so they walk up stairs and slopes without sliding. A limp from a hurt leg shows in the step.
  - After each physics step the feet and shins go back to the walk's own pose. A toe scraping the ground used to flick the foot by 25 to 60 degrees at every push-off, more than twice a second for each person. A leg that something really blocks is left alone.
  - The crowds at the stadium, in the store, on the beach and in the desert ease from one pose into the next in about a quarter of a second, and changing pace carries on from the same step.
  - Every physics part is moved to match the pose each step, so the body still pushes, bumps and gets pushed by real objects.
- The ragdoll takes over when something knocks them: a shove makes them stumble and catch themselves, a hard hit, a throw, slippery ice or the Fall button knocks them down, and they get back up.
- People knock each other about: a run-in at speed makes both stumble, the one who was hit more than the one who ran, and a fast one can knock either over (bigger, sturdier people stay up more often). Going limp and coming back is a smooth blend, not a switch.
- With **Can't get hurt** turned off, you are still built sturdier than everyone else. Walking or running into people, or people running into you, never knocks you over: you push through and they are the ones who stumble and fall. Walls and furniture don't floor you either.
  - Only a really hard hit puts you down: a cannonball, an anvil, a crate flung at you, a body thrown into you, or a bomb going off close by. A bomb further off only shoves you. A crate just nudged into you does nothing.
  - Ice and the Fall button still drop you as before, and you still get knocked out by the hardest hits.
- The cast follows the concept sheet: a construction worker, a chef, a girl in a pink hoodie, a varsity jock, a police officer, a scientist, a delivery driver, a ninja, and you.
  - Each one is a textured 3D model made in Meshy from a front and back picture of the character, then rigged there.
  - `flop-lab/tools/bake.mjs` fits each rigged model onto the ragdoll. It moves the model's 24 bones onto the 14 physics parts, poses the model to match the ragdoll standing still, and makes the file small (about 300 KB each).
  - In the game each person has their own skeleton, and every bone follows its physics part, so the models stretch, bend and fall exactly as the ragdoll does. Arms turn about the model's own shoulders and elbows, so sleeves stay on.
  - In first person your own body is hidden, so looking down you see the ground (and your shadow), not the inside of your shoulders. It comes back when you go back to the view from behind.
  - The people from the 10th on reuse these models, so you'll see the same faces twice.
  - The model faces are part of their texture, so they keep one expression. The simpler built-in people still blink and change expression.
- The other people have personalities (cheerful, grumpy, curious, timid, sleepy and more):
  - They wander, chat with each other, sit on benches and greet you.
  - They dodge things thrown at them, run from bombs, react to loud noises, and avoid the yard's dangerous machines.
  - Short speech bubbles show what they say.
- Everyone has **something to do**, and needs that come and go:
  - The builder hammers away at a brick wall going up on the building site south of the plaza, and at a plank on the sawhorse.
  - The cook grills burgers at the grill in the park: the coals glow, smoke rises, it sizzles, and the burgers hop over when flipped.
  - The scientist goes round the test machines (the launch pad, the target, the punching bag, the seesaw, the trampoline and the fan) with a clipboard, taking notes.
  - The courier carries parcels from the pile by the door to drop points round the yard and sets them down there.
  - The police officer walks a patrol round the plaza. A fight, a gunshot, a scream or a bang brings them running instead of sending them away: they shout, come close, keep an eye on you until it's over and then say "Move along."
  - The student, the athlete and the ninja have the day off: they wander, chat and sit about.
  - Workers work a shift, take a break, then go back to it. Each one holds their tool while they work.
  - People get hungry. They walk to the grill, wait at the counter, order, get a burger from the cook and eat it at the picnic table (or the café table if it's full), with the plate on the table in front of them. No cook at the grill means they bring their own.
  - People get tired, faster when they run about (the sleepy one fastest), and nap on a bench with their head nodding until they're rested.
- An **icon over each head** shows what they're up to: ! alert (a loud noise, or the police on their way), ? confused (something to look into, or dizzy), Zzz resting, a gear working, a fork and knife eating or cooking, a heart happy and an anger mark fighting. The icons pop in, bob and grow a little with distance so you can read them across the yard. They hide while the person talks or films. Head icons in the Menu turns them off.
- The scanner names each person's job and shows their mood, and whether they're hungry or tired.
- You can **punch** people. With empty hands (the Grab tool), walk up to someone and the Use button (E) turns into **Punch**, with a fist on it.
  - Each tap throws a jab with one hand, then the other, and your hands come up in a guard for a moment after. A punch lands on the head, chest or stomach, hurts, and rocks them back.
  - Once a fight starts you go into first person with your gloved fists up in front of you, and you go back to the view from behind a few seconds after it ends.
    - Punches chain into a combo if you keep tapping: jab, cross, hook, then an uppercut that snaps the head back. Hold Punch (or E) to keep throwing.
    - Where you look picks the target: look at the face for a head shot, lower for the body, and at the hips or lower for the legs. A small Head, Body or Legs label next to the crosshair shows which.
    - Hold **Block** (or B, or the right mouse button) to bring both gloves up in front of your face. Punches that land on your guard do very little.
    - They block some of your punches too, more often when they're angry and least against hooks and uppercuts. Their punches knock your view about.
    - **Kick** (the Kick button, or K) reaches a step further than a punch, and you see your leg come up. Where you look picks the kick:
      - A head kick hits hardest and often knocks them down.
      - A body kick knocks them back a long way and sometimes knocks them over.
      - A leg kick hurts the thigh; three in a row, or one on a badly hurt leg, sweeps them off their feet. Enough of them and they limp.
      - Hold Kick to keep kicking. They can block head and body kicks, but not leg kicks.
    - **Takedown** (the Crouch button turns into it in a fight, or Ctrl) shoots you in at their waist from up to about 2.5 m away and puts them on the ground, with you on top:
      - It works best on someone who is hurt or limping, and worst on someone angry or with their guard up. When it fails they stuff it and push you back.
      - On top you kneel over them, look down, and Punch rains blows on the head or body you're looking at. They stay down while you're there.
      - The button reads **Get up**; press it to stand. You also get up after about 6 seconds, or once they're knocked out.
    - The buttons come down to a big Punch, Kick, Block, Takedown, Run and Jump.
  - Punches and kicks bruise, like in real life. The spot where one lands goes red straight away, then darkens to purple over about ten seconds and to blue over about half a minute.
    - Each hit on the same spot makes the bruise bigger and darker. The fifth splits the skin: a cut opens, sprays a little and bleeds (with blood and gore on; with it off, the bruise just gets darker).
    - Bruises show on clothes as well as skin, on the face as well as the body, and on you too. Revive clears them.
  - Most people fight back. They get angry, say so, put their hands up and come after you, throwing a punch about every second while you're in reach, and now and then a kick from a step away. Their punches and kicks hurt you and rock you back, but don't knock you over.
  - The timid ones, and anyone already badly hurt or missing an arm or leg, run away instead.
  - A fight ends when one of you is knocked out (they say something smug if it's you), when you get more than about 13 m away, or after about 14 seconds without being hit. Fists only knock people out, even with blood and gore on.
  - Everyone within about 18 m stops what they're doing and films you. Each takes out a phone, holds it up with its camera and light toward you, and a blinking REC shows over their head. They keep a few metres back: the curious come closest, the timid stay furthest away.
  - While they film they say things like "I'm getting this!" or "This is going viral!", and they turn to keep you in shot. Each punch keeps them filming. About 10 seconds after the fight ends they put the phone away, sometimes saying they posted it.
  - A gunshot still sends nearby filmers running.
- You can **drive every car in the game**: the parked cars along the streets, in the Freshway car park and on the plaza as well as the sports cars, and the plaza's monster truck, bulldozer and tank. Walk up to one and a yellow **Drive** button appears (or press E); tap it to get in, whatever you're holding.
  - The yard's buttons give way to the car's: **◀ ▶** arrows to steer at the lower left, **Gas** and **Brake** pedals and a **Handbrake** at the lower right, a speedometer (km/h, the gear and how damaged the car is) at the top right, and **Get out**, **Respawn**, **View** and **Horn** at the top left. On a computer: W gas, S brake, A and D steer, Space handbrake, H horn, C view, R respawn, E get out.
  - It's a rear-wheel-drive sports car on real suspension: about 4.5 seconds to 100 km/h and a top speed near 140 km/h. Steering gets gentler the faster you go, and it grips about as hard as a real car, so it slides before it rolls. Traction control eases off the power when the back starts to slide, so Gas in a bend doesn't spin you round. Brake hard and it stops; keep holding Brake once stopped and it backs up. The handbrake locks the back wheels so the back slides round, for skids and spins.
  - The camera follows from behind and swings round after the car. View switches between far behind, close behind and a bonnet view, and the camera pulls in when a wall gets in the way. It shakes when you crash.
  - Drag anywhere on the screen to look around the car, up and down too, even while you hold Gas and a steering arrow. Standing still, the view stays where you leave it; once you're driving and have let go for a moment, it swings back behind. In the bonnet view a drag turns your head.
  - Crashes do damage: the bodywork dents in where it was hit, more the harder the hit, and panels come off: the bumpers, bonnet, boot lid and doors. They lie where they fell and you can pick them up. A hurt engine smokes, grey then black, and gets weaker. **Respawn** gives you a fixed car, back on its wheels, where you are.
  - Hit someone and they go flying. People jump out of the way of a car coming at them, and stop picking fights with you while you're in one.
  - The cars have glossy paint under a clear coat, so the sky and the town shine in it and the dark windows read as glass. The lamps work:
    - headlights come on when someone gets in, and the tail lights with them;
    - the brake lights and a third brake light on the rear glass glow bright red when you brake;
    - white reversing lights come on when you back up;
    - the indicators flash twice with a chirp when you get in, and the hazard lights blink on a wrecked car.
    - A hard knock near a lamp smashes it, with a scatter of its glass; Respawn mends it. Lamps on a bumper or the boot lid fly off with it.
  - Each car has made-up number plates front and back (FLP 284 and so on), which go with the bumper if it comes off.
  - The exhausts breathe a little at idle and puff a cloud when you pull away hard; lift off the gas at speed and they bang and spit a flame. Sliding tyres smoke from the wheels that slide.
  - Five cars are parked around the yard and the town. They're Meshy-made models (`flop-lab/models/car.glb`); the wheels, bumpers, bonnet, boot and doors are cut out of the model when the game loads, and rays find the painted lamps, plates and exhausts on the model so the working ones sit right over them.
  - **You can wreck every car.** Crashes, bullets, blades, fists, kicks, the hammer, bombs and rockets all wear a car down.
  - Each hit dents the metal where it lands, breaks the lamps beside it and works the nearest panel loose. Shoot a **tyre** and it bursts: the car sinks on that corner, pulls to that side and loses power.
  - At 100% the car **catches fire**. You get about 5 seconds to jump out (or away) before it **blows up**: panels and wheels fly off, anyone close is thrown, and cars parked beside it can catch fire too.
  - A burnt-out wreck can't be driven. Once you've gone well away it's cleared, and a fixed car waits where it used to stand.
- **The big machines:**
  - The **monster truck** rides high on big soft wheels and climbs over things (about 90 km/h).
  - The **bulldozer** is slow and very tough, and shoves cars out of the way. It turns on the spot on its tracks.
  - The **tank** also turns on the spot. Its turret follows wherever you drag the view, and its Horn button becomes **Fire**: a shell that explodes on whatever it hits, every 1.3 seconds.
- A parked car costs almost nothing: all of them are drawn together from one shared model (a light copy of it further away) in their own colours, and one turns into a real, drivable car only when you walk up to it, drive at it or hit it.
- A **gas station** stands on the first street into town, to the west, where a tall glass tower used to be: a red canopy over three pumps, a price sign, an ICE freezer, a drinks machine, and a shop with glass doors, shelves of snacks, drinks fridges, a coffee counter and a till.
  - Cars burn **gas** as you drive, more with your foot down. The speedometer shows the tank, a warning pops up at 15%, and an empty car has no power. Respawn keeps whatever was left (at least 10%).
  - Park beside a pump and a green **Fill up** button appears (or press G). Pick Regular ($2.99 a gallon), Plus ($3.49, 4% more power) or Premium ($3.99, 8% more power), and the attendant walks over and fills the tank with the hose. Or get out and use **Pump gas** at the pump yourself. The pump screens count up the dollars and gallons, and the money comes out of your cash as it goes in.
  - Your **money** shows at the top left, under the buttons, when you're near the station. You start with $60, and it's kept between visits.
  - Use **Open** at the shop door. Inside, the view switches to first person so the camera isn't squashed against your back, and back again when you walk out (unless you picked a view in there yourself). At the counter **Buy** brings up the shop: hot dog, sandwich, donut, chips, candy bar, soda and coffee. The cashier comes to the till to serve you. What you eat heals you, and the sweet things and drinks give you energy. With nobody at the till, you help yourself.
  - The **attendant** (a Meshy-made model from a character sheet, `attendant.glb`: red cap, red polo with a yellow band, ID lanyard, cargo trousers) changes job every minute: sweeping with a broom, minding the pumps, working the till, carrying boxes in and stocking the shelves, then cleaning the windows with a squeegee and spray bottle, and round again. They walk through the door and round the counter and the shelves to get there, and drop what they're doing to serve you. If they die or are cleared away, someone new takes the shift a minute later, once you're well away; Revive brings them back as well.
  - Point a gun at the attendant and they put their hands up. With a weapon in hand near them, a red **Rob** button appears (or press Q): the cashier goes to the till, hands over $160 to $320, then ducks down behind the counter with their hands up and calls the police. The alarm rings and red lights flash. You're **wanted** for 75 seconds: the police run after you, and if one catches you, you're knocked down and the money goes back. The till stays empty for a couple of minutes.
- **Animals** live in the yard and the town: five dogs, five cats and four flocks of pigeons, Meshy-made models (`dog.glb`, `cat.glb`, `pigeon.glb`) that the game moves by hand: legs that trot, a head that turns to look at you, a tail that wags.
  - Dogs wander, sit, sniff about, come over to you and follow you around for a while, bark at fights and at the horn, and chase cats.
  - Cats sit, wander and keep their distance: they slink off from anyone who comes running and hiss at dogs.
  - Pigeons walk about pecking at the ground, and fly off together when someone gets close, a dog comes by, or there's a loud noise. They land again a little way off.
  - A gunshot or a bang sends them running. Hit one with something thrown, or with a car, and it yelps, tumbles over and runs off; animals never get hurt.
  - With empty hands, Use turns into **Pet** next to a dog or a cat: a dog sits and wags and follows you for longer; a cat purrs (unless you came running at it).
- The body scanner shows a simple body diagram with each part's condition, plus stamina, balance and heart rate. It also lists the effects of injuries: a limp from a hurt leg, dizziness after a knock to the head, a weak arm, and being winded. Injuries heal over time, and faster while sitting. Nothing is graphic.
- The scanner's tabs go inside whoever is scanned: Bones (31 named bones, front and back), Joints (cartilage, ligaments, tendons, fascia, joint capsules, synovial membrane and fluid, menisci, bursae, discs, periosteum, marrow), Muscles (37, front and back), Organs (32, grouped by body system), Nerves, Fat and soft tissue, Skin (its three layers, glands, follicles and cells), Layers (the trunk from the organs out to the clothes) and Build (which parts of a realistic 3D human this game really simulates). Tap a name or the picture to see what it does and how that part of this person is doing right now. Each structure takes the colour of the part it sits in, the heart beats at the person's heart rate, the lungs move with their breathing, and the skin shows their own skin tone and hair colour. The people in the yard look the same as always; none of this is drawn on them. Reproductive organs are left out: this is an all-ages slapstick game.

### The research lab

The first building on the left as you walk into town from the plaza is a two-storey research lab, where a tall office block used to stand. It's built from the concept picture: white panelled walls on a dark base, yellow bands, glowing blue windows and a turning atom over the door.

- **Outside:**
  - Glass doors slide open when someone comes near.
  - A tall glass DNA tank out front glows blue round a turning double helix, with bubbles rising through it.
  - Pipes run up the walls, with security cameras, planters, a bench, a bike rack and warning beacons.
  - On the roof, fans spin in their boxes and a satellite dish turns beside a blinking aerial.
- **Every room can be walked into:**
  - **Ground floor:** the lobby with its reception desk, the medical bay, the chemistry room, the main lab in the tall hall, the physics lab and the storeroom.
  - **Upstairs** (by the stairs or the lift): the break room, the control and security room, the robotics room and the creature lab.
  - **Secret lab:** under the storeroom, reached by a hidden lever and a lift.
  - The doors open by themselves, and the lift goes up and down between the floors.
- **The Use button works whatever machine you're next to:**
  - The **healing pod** heals you.
  - The **DNA scanner** reads out a silly result.
  - The **chemical mixer** gives you glowing goo, foams over, or blows up in a cartoon bang that knocks people over.
  - The **gravity ring** in the physics lab switches between zero, heavy and upside-down gravity for everything inside it.
  - The **coffee machine** fills your energy, and the **snack machine** gives you a snack.
  - The **robot** waves and dances, and sometimes goes haywire.
  - In the creature lab you can **feed the creature**. Tap its glass three times and the tank breaks: the creature gets loose and the creature biologist chases it down. It never gets hurt.
  - The **alarm button** in the control room makes the alarm ring and the lights flash, and everyone heads out the front until the safety chief turns it off. The control room's screens show the security cameras.
  - In the secret lab, the **reactor core** can be overloaded until it blows (and resets itself), and the **cloning pods** make up to three copies of you.
- **Things to knock about:** glass jars on the benches break when they're hit, knocked off or shot, and spill puddles that spread and fade. Crates, carts and bouncy balls move with real physics.
- **Ten scientists work there**, each a Meshy-made model with their own look, voice, personality and set of jobs (`lab_*.glb`):
  - Prof. Otto Kessler, the lab director
  - Dr. Ben Hollis, robotics engineer
  - Dr. Finn Larsen, physicist
  - Dr. Adam Reyes, geneticist
  - Dr. Jay Okafor, chemist
  - Dr. Pia Moreno, creature biologist
  - Dr. Clara Voss, the lab doctor
  - Toby Marsh, the intern
  - Nadia Sorel, safety and security chief
  - Gus Ferreira, facilities engineer
- **What they do:**
  - They work at computers, microscopes and machines, run experiments, sit down for a coffee in the break room, go up and down the stairs, and look in on each other.
  - They jump when something breaks or blows up, and go to help anyone who falls.
  - You can talk to every one of them with the mic or by typing, like anyone else. They know the lab's rooms and machines: ask one to go to the break room, or to use the healing pod, and they go and do it.
- **Speed:** only the scientists on a floor you can see move in the physics. The rest rest out of sight while their day goes on, and come back by the stairs or the lift when their next job is near you, so the lab stays quick on phones.

### The Freshway supermarket

Freshway fills a whole block in the west of the town, where two glass towers used to stand: a supermarket with a car park in front and loading docks behind. It's on the map.

- **The building:** an arched sign over sliding glass doors, striped awnings, fruit stands outside and a trolley shelter. Inside are nine rows of shelves with numbered aisles, a produce market, a bakery, a deli, a butcher, dairy and frozen walls, flowers, a service desk and six tills. Behind the staff doors are a staff room, the manager's desk and a warehouse with racks and three dock doors.
- **100 customers** (shoppers, seniors, parents, children, students and tourists) in different clothes and heights:
  - They walk in from the street or the car park, take a trolley or a basket, pick things off the shelves, queue, pay, bring the trolley back and go home. Then someone new comes in.
  - Children stay close to their parent.
  - They find their way round the shelves, keep clear of each other and step aside for you.
- **The staff:** a manager, five cashiers and a customer service clerk, three stockers, a forklift driver, a baker, a deli clerk, a butcher, a florist, two security guards, a cleaner, a greeter and a delivery driver.
  - The shelves really empty as people buy, and the stockers carry boxes from the warehouse to fill them.
  - A **truck** comes along the back street every couple of minutes and backs up to a dock. The door rolls up and the **forklift** unloads it onto the racks. Both stop if you're in the way.
- **What you can do** (all with the Use button):
  - **Trolley** takes one from the rows by the entrance or the shelter. Walk to push it, and **Let go** leaves it. Grab does the same.
  - **Take** picks the next thing off the shelf you face. It goes in your trolley (up to 30 things), or in your hands (up to 3). The count and the price show next to your money.
  - **Pay** at a till with a cashier. Food goes in your bag, and **Eat** appears when you're hurt or tired.
  - Walk out without paying and the alarm goes off, you're wanted for 40 seconds, and security runs after you.
  - **Take box** in the warehouse, carry it to the shelf under the green arrow and **Fill shelf** for $8.
  - **Take order** in the warehouse and **Deliver** it to the place marked on the map, for more money the further it is and a tip if you're quick. The box rides along if you get in a car.
  - **Open till** behind till 6, then **Scan** what customers put on the belt. You're paid for each customer.
- **When something happens:** a gunshot or an explosion sends the customers running for the doors, and some crouch down first. They leave their trolleys behind, staff hide, and security comes. People come back after a while. With nobody at a till you can take the cash, which makes you wanted.
- **How it's drawn:** the people are copies drawn by the graphics card, like the stadium's crowd. Anyone you talk to, hit, shoot or run into becomes a full person who can answer you, and goes back to shopping when things are calm. Children are never hurt.
- The twelve new characters (all the staff, the shopper and the senior) were drawn in Higgsfield from the concept sheet and built and rigged in Meshy. They're packed into `mart.glb` with the stadium's parent, child, student and tourist, and the file only loads when you get near the store.

### The ocean

A really big ocean starts behind the yard: 4.4 km wide and over 3 km out to sea, with seven islands. Walk down the boards and over the railway to the beach, or tap Menu and **Go to the beach** (the same button brings you back to town).

- **The beach:** umbrellas and loungers you can sit on, a lifeguard tower, a volleyball net, sandcastles, beach balls that float, palms, crabs, and a long wooden pier with speedboats tied up at the end. Your feet leave prints in the sand.
- **The people:** a hundred of them spend the day here.
  - Some lie in the loungers or on towels, some picnic in circles, and children build the sandcastles. Six play volleyball at the net and five keep a ball up in a ring. Others swim, float in rubber rings, splash each other in the shallows, stroll or jog along the water, or queue at the ice cream cart and walk off with a cone.
  - Now and then someone gets up from their towel, goes for a dip and comes back. Two lifeguards in red jackets watch, one from the tower.
  - Stop beside someone and they say hello. You can talk to any adult, and they know what they're doing there. Anyone you talk to, hit, shoot or run into becomes a full ragdoll person, and goes back to their place once things are calm.
  - A shot or a blast sends the crowd running or cowering; they come back later. The children are never hurt.
- **The water:** real waves that the boats, buoys and swimmers ride on. It's clear over the sand and dark blue over the deep, with breakers and foam where it meets the shore.
- **Swimming:** wade in and you slow down, then you swim: a front crawl when you move, treading water when you don't.
  - **Crouch** (Ctrl on a computer) dives. A breath bar shows how long you have left, about 20 seconds, and out of breath you come up by yourself. **Jump** hops you out of the water.
  - Under water it's blue and hazy, with corals, sea grass, starfish and three schools of fish that part around you.
  - People who fall in swim too, and anyone knocked out floats.
- **Bring people along:** ask someone to follow you, or to go to the beach or the pier. They look out for the train, wait for it to pass, cross the railway and walk or swim after you.
- **Speedboats:** six of them, three at the pier and one each at Palm Island, Smoke Island and Lost Island. Stand next to one (or swim up to it) and tap **Drive**. They do about 90 km/h, lift their nose, lean into turns, jump off waves and leave a wake. Get out beside the pier and you step onto it. They can be wrecked like the cars, and then they sink.
- **Cars** splash in, float a moment, flood and sink. You swim out, and **Respawn** puts the car back on the sand.
- **The islands:** Palm Island (a hut and a treasure chest), Lighthouse Rock (a lighthouse with a turning beam), Pirate Cove (a shipwreck), Turtle Beach, Smoke Island (a volcano with lava that smokes), Far Palms and Lost Island (a ring of old stones). Five **treasure chests** hide on them, with $150 to $500 each. A cargo ship and three sailboats pass by.
- **The sea animals** (the shark, dolphin, whale, turtle and gull are Meshy-made models; the fish and crabs are built in the game):
  - **Dolphins** swim in a pod of five. They race beside your boat, leap, and come to see swimmers.
  - A **whale** comes up to breathe, blows, and now and then jumps right out of the water.
  - **Sharks** cruise. Swim far out for long and one circles you, closer and closer to a drumbeat, then bites once and leaves. Get into a boat or onto land, or use **Punch** when it's close and it swims off.
  - **Turtles** paddle about and rest on Turtle Beach. **Gulls** wheel over the pier and land on the sand until you run at them. **Crabs** scuttle off sideways.
  - You can **pet** the dolphins and the turtles. None of them ever get hurt.
- The map shows the sea, the islands, the pier and the bigger animals. Away from the coast none of it is in the physics and the people on the beach stand still, so the rest of the world doesn't pay for it.

### The desert

A sandy desert about half a kilometre long starts just past the east side of town. Drive out along the middle street, or tap Menu and **Go to the desert** (the same button brings you back to town).

- **The place:** 14 dunes (the big one is 23 m high, and you can walk or drive over it), red striped mesas and pillars, a rock arch wide enough for a car, cacti, dead trees, an oasis with palms and reeds, a camp with two tents and a fire, and the bones of something enormous. Wheel tracks lead from the gate to the oasis.
- **The animals** (camels, desert foxes, meerkats, vultures and tortoises are Meshy-made models; the rattlesnakes, scorpions and lizards are built in the game):
  - **Camels** graze, kneel down to rest and drink at the oasis. Annoy one and it spits at you.
  - **Desert foxes** dig, pounce on things in the sand and sit up to look around. They bolt from anyone running.
  - **Meerkats** forage round their burrows while one stands guard. Run at them and they all dive underground, then peek out before coming back up.
  - **Tortoises** plod about. Bump one and it pulls into its shell and slides.
  - **Vultures** circle, land on the bones and the dead trees, and take off when you come close.
  - **Rattlesnakes** coil and rattle when you come near; stay and they bite. **Scorpions** raise their tails and sting. **Lizards** do push-ups and dash away.
  - Crouch or walk up slowly and you can **pet** the camels, foxes, meerkats and tortoises. Like the animals in town, none of them ever get hurt.
- **The people:** ten of them. Three sit round the camp fire, one rests by a tent, a guide looks after the camp, one sits by the oasis, two dig out the giant bones, and two hike from place to place. You can talk to all of them.
- **The weather:** the wind drifts sand and rolls tumbleweeds, the air turns hazy and warm, and a dust devil wanders about that throws whoever it touches. Cacti prick. Your feet leave prints in the sand and splash in the oasis.
- **Cars** are carried over the dunes by their wheels, with extra pull uphill in sand.
- Far from the desert its rocks and animals leave the physics and its people stand still, so the rest of the world doesn't pay for them.

### The World Cup stadium

Two miles south of the town, at the end of its own road, stands a World Cup stadium about as big as the whole town. It's built from two concept pictures. Drive down the road, or open the Menu and tap **Go to the stadium** (**Back to town** brings you home). Three cars wait in its car parks with full tanks for the drive back.

- **Outside:**
  - A glowing purple and blue bowl with a WORLD CUP sign, banners and big screens on its front.
  - On the roof, a giant football sits in a golden ring, with searchlights sweeping the sky round it.
  - Floodlights, flags and palm trees, and a plaza with a golden cup on a pedestal and two giant balls.
  - Hundreds of people come and go on the plaza: arriving from the car parks, queueing at the box office and the turnstiles, and buying food (see **5,000 people** below).
- **Inside:**
  - A full-size pitch, 105 by 68 m, with goals and nets, dugouts, scrolling ad boards and four floodlight towers.
  - A big screen shows the score and the clock.
  - Two tiers of stands with about 36,000 plastic chairs, blue with red and white blocks, and purple ones in the VIP box. Every chair is a real 3D chair you can see from the pitch or the rows.
  - The spectators (see below) sit on those chairs on both tiers, spread out over the whole stand. The rest of the chairs are empty.
  - **In small groups:** everyone came with up to four others (about 1,160 groups: some on their own, most in twos to fives). A group sits side by side in one row. Groups keep apart: only every other row is used, so there's a free row in front of and behind each group, and the empty chairs are shared out evenly along the rows. No other group sits within about 3 m (3.5 m in the family end).
  - Students have the west end, families the east end and the lower corners beside it, and everyone else the long sides and the other corners. The VIP box is still full.
- **5,000 people, every one with a job.** Besides the 22 players and the referee on the pitch, they are:
  - **In the stands:** 2,754 fans, 400 family members (parents with their children), 300 students, 200 tourists and 100 VIP fans.
  - **Working:** 300 security stewards, 200 police officers, 200 stadium workers, 120 shop workers, 100 match officials, 80 medics, 60 camera operators, 50 secretaries, 32 coaches, 24 substitutes and 2 substitute keepers (44 players and 4 keepers in all), 11 more referees (12 in all), 20 announcers, 16 commentators and 8 hosts.
  - They have twenty-two looks: the fan and the police officer, the twelve stadium models (`fc_*.glb`), and eight more made in Meshy from the concept sheet and packed into `crowd.glb` (a secretary, an official in a suit, an announcer with a headset, a student, a tourist, a VIP in gold, a parent and a child). Each one has a name, a slightly different height, a personality and a voice.
- **What they do:**
  - **Spectators** come from the car parks, show their tickets at the turnstiles, maybe buy a hot dog or a drink, walk the concourse, climb to their own section and find their own seat. People in the upper tier climb up from the top walkway at the back of the stand. Then they sit down on their chair and watch, hands in their lap: they clap, cheer and jump up for goals, join the Mexican wave, eat, drink and take pictures. Students at the west end stand and sing the whole match, and the keenest fans everywhere stand up to cheer, clap or wave. At full time some groups go home together, and new groups arrive.
  - **Stewards** check tickets at the turnstiles and guard the gates and the pitch. **Police** patrol in pairs and run to trouble. **Medics** wait at their posts and go to anyone hurt, then take them to the medical centre.
  - **Secretaries** sit at the box office and reception desks, typing and answering questions. **Shop workers** sell food, drinks and shirts at the stalls. **Workers** sweep, keep the grounds and fetch the balls.
  - **Substitutes** warm up on the touchline and come on during the match. **Assistant referees** run the lines. **Coaches** stand at the dugouts, shout instructions and react to the goals. **Camera crews** follow the ball. **Commentators** talk at their desks. **Announcers** and **hosts** welcome people and introduce the teams.
  - **Groups walk together:** a group arrives and leaves as one. The first of them finds the way; the others walk in their footsteps, two side by side, about a metre behind, and hurry to catch up if they fall back. Each goes up their own stairs to their own seat at the end, and on the way out they meet up again on the concourse. Groups that start out on the plaza or in the car parks start at least 8 m from any other group. If the first of a group gets hurt or stops to talk to you, the others carry on alone; if they run, the others run with them.
  - Walkers keep to the walkways, the aisles and their own row, so they don't walk through walls or seats.
  - **Walking round things:** the stadium has a walking map of every wall, stall, kiosk, barrier and the trophy stand, in 40 cm squares on each floor. Anyone heading somewhere plans a path round them, keeps clear of corners, and plans again if they get stuck. People going to a gate on the far side of the stadium walk round the outside of the bowl instead of through it. Stewards, police, medics and workers whose post or round was inside something were moved to the nearest clear spot.
- **Talking to them:** anyone near you can be talked to with the mic or by typing. They turn to you, know their own job and where they are, and do what you ask if they can (see [Talking to people](#talking-to-people)).
- **When things go wrong:** a gunshot, a blast or a scream sends the people nearby running for the exits, and ones further away duck and cover their heads. A fight makes them stop and watch. Police come running and medics come to the hurt.
  - **They're real when it matters:** anyone you walk into, punch, kick, cut or shoot turns into a full person on the spot (one sitting down stays sitting on the chair), with the same body, feelings, voice, wounds and blood as everyone else. They fight back, film you on their phone, run off or fall. When you leave them alone they turn back into a copy.
  - **Children are never hurt.** Hits, shots and blasts pass them by, and they run off with their families.
  - **People down** counts how many you've killed. Up to 30 bodies stay as full bodies; older ones are laid out where they fell, up to 300. **Reset the yard** (in the Menu) brings everyone back.
- **Speed:** the 5,000 are copies drawn in one go on the graphics chip, animated there too, with less detail the further away they are. Only people you can see, or ones moving, are moved every frame. At most 34 of them are full people at once: the ones near you, the ones you talk to and the ones you hit.
  - Copies more than about 52 m away use a fourth, plainer shape (132 triangles for a fan instead of 357).
  - Full people far from you swap to a plainer copy of their own model (about 3,000 triangles instead of 14,000): past 23 m on a computer, past 13 m on a phone. On a phone, full people more than 25 m away cast no shadow. Looking out from the stands, that cut the triangles drawn for full people (with their shadows) by more than two thirds, and everything drawn from 1.19 million to under 0.75 million a frame.
  - Full people beyond the first 32 used to be skipped by the drawing code, so their model stayed frozen where they were dressed. Now they move and are simplified like everyone else.
  - **No more black or purple people:** on phones, every character picture is shrunk to 512 pixels when it loads, so all the stadium's people fit in a phone's graphics memory (the full-size pictures could run out of it and draw people black). The crowd's darkest colours are lifted a little so dark uniforms read as navy or charcoal, not as solid shadows. The host copies far away, which came out lavender, are now coloured from their own picture.
  - The crowd's shaders and pictures are prepared while the stadium loads, a little each frame, instead of the moment you first see them, so walking in doesn't stall.
  - The 36,000 chairs are drawn only when you could see them: from inside the stadium, or from above its walls. Outside on the plaza, at the gates and in the car parks, they used to be drawn behind the walls anyway.
  - The trees and lamps along the 2-mile road are cut into 150 m stretches, so only the stretches near you are drawn and put into the shadows. Before, all of them were, even at the stadium.
  - Together, the chairs and the road cut what's drawn on a phone, shadows included, by about 40% on the plaza, 45% at the gates and on the concourse, 15% in a seat low in the stand and 23% high up.
- **The match:**
  - Solaria (red) play Nordvik (white), eleven a side in a 4-4-2, with keepers and a referee.
  - The 90 minutes take six real minutes, with half time and full time. Then a new match kicks off.
  - The players pass, dribble, tackle and shoot, and the keepers save and hold the ball. A ball over the line becomes a throw-in, a corner or a goal kick.
  - A goal brings GOAL! on the big screen, a roar and a whistle, and the host calls it.
  - Matches usually end with one to four goals.
  - Walk out through the players' tunnel and **Kick** (or Use) any ball at your feet the way you're looking.
- **Ten rooms under the north stand,** all walkable:
  - **Locker Room, Training Area, Press Room, Players' Tunnel, Medical Center:** off the corridor on the pitch side. **Get treated** in the Medical Center heals you fully.
  - **VIP Lounge:** a bar, sofas and a screen.
  - **Fan Shop:** at the till, **Buy** a match ball ($25), an air horn ($6), a scarf ($12) or a little gold cup ($18).
  - **Hall of Trophies, Broadcast Studio:** the hall opens onto the concourse.
  - **Control Room:** start the **light show** at its console.
  - **Food Court:** on the concourse, **Buy food** at the hot dog, pizza and drinks kiosks. Food heals you and drinks give you energy.
  - Inside the rooms the view goes to first person and comes back when you walk out.
- **The named staff:** besides the crowd, 14 staff are full characters all the time:
  - Coach Rosa Medina (Solaria) and Coach Gunnar Ask (Nordvik) on the touchline
  - Mia Laurent, the match host
  - Sam Okafor and Jules Hart, commentating from the studio
  - Officers Kim, Brandt and Diaz on security
  - Tess Moreno in the control room
  - Omar Haddad at the food court
  - Dr. Lena Park, the stadium medic
  - Ray Castillo and Ivy Brooks behind the TV cameras
  - Pete Nolan at the fan shop
- **Speed:**
  - Players more than 20 m from you move without full physics.
  - The players rest when you aren't watching the pitch.
  - Staff wake only when you come near their post.
  - The town's people rest while you're at the stadium and wake exactly where they stood when you come back.

### Talking to people

- **Hold the mic** (the blue button at the top left, or hold M) and speak, then let go to send. While it listens, the mic glows and sound waves move with your voice, and what it hears shows on screen as you speak. Tap **Chat** (the orange chat bubble, or press Enter) to type instead.
- The person you're facing answers, or the one you name ("Nia, come here"). They turn to look at you, their mouth moves with the words, their face shows how they feel, and what they say shows as a subtitle. Each person has their own voice; **Voices on/off** in the typing bar turns the speech off and keeps the subtitles.
- Everyone has a **name, a personality, feelings and a memory of you**. They remember your name if you tell them, what you've told them, and how much they trust you, and this is kept in the browser between visits. People who chat with each other pass your name on.
- They **do what you ask** if they want to, using the same bodies and physics as everything else: follow me, come here, stay, sit down, run away, jump on the trampoline, jump, pick up that box, bring it to me, drop it, throw it, push that, go to a place (the trampoline, the tower, the gas station, a room in the lab and more), use a machine in the lab, are you hurt? (they hold where it hurts), help someone who's down, and fight me. "That" means whatever you're looking at. They can say no: when they're scared or angry with you, badly hurt, or it can't be done.
- **Feelings:** happiness, sadness, anger, fear, surprise, confusion and pain rise and fade. Pushing, hitting or knocking someone over makes them angry or scared depending on who they are, and they say so; they get surprised and look when someone nearby falls, and a kind one goes over to help. Show-offs and curious people go and bounce on the trampoline or kick a ball about on their own, and people greet you when you come back.
- **Where the answers come from:**
  - In the published version, people answer with Claude. What you say, and what that person can see and remembers, is sent to Claude, and the answer comes back as words, a feeling and one action. The microphone is only on while you hold the mic.
  - Without Claude (opening the file another way, or if Claude is switched off), people still understand plain commands like the ones above and answer in character. The bar shows **Offline replies** then, and the browser's own speech recognition and voices are used where it has them.
  - Only someone near you is asked, and only when you speak to them; everyone further away keeps to their own simple routines, so the game stays quick on phones.
- **Every answer is checked** before anyone moves: the action must be on the game's list, and what it's about must be a person, thing or place that's really nearby. Anything else is dropped and they just talk. What they say is shown as plain text.

#### Running it with your own server

`flop-lab/server/npc-ai.mjs` serves the game and answers its people with Claude, so the API key stays on the server and never reaches the browser.

```
cd flop-lab/server
npm install
ant auth login        # or: export ANTHROPIC_API_KEY=...
npm start             # then open http://localhost:8080
```

- It reads the key from the environment (or the `ant auth login` sign-in) and nowhere else.
- It uses the same prompt, action list and checks as the page, read from `index.html` itself, and checks every answer again before sending it back.
- It takes only small JSON requests from its own page (16 KB at most), answers 20 questions a minute from each address and 8 at a time, and serves only the game's own files.
- It asks Claude Opus 5.5 (`NPC_MODEL` changes it) at low effort, for quick answers. If Claude declines an answer, the API retries it on a fallback model in the same call (the `server-side-fallback` beta), and if that fails too the person answers offline.
- `PORT`, `HOST`, `NPC_PER_MIN` and `NPC_BUSY_MAX` change the port, the address it listens on (only this computer by default), and the limits.

### The yard

- A big concrete test plaza:
  - a 12 m steel tower with stairs and a long slide, a 20 m stone tower, and a brick wall with a door that swings open and eases shut
  - a boxing ring with bouncy ropes, and sports cars, a monster truck, a bulldozer and a tank you can drive
  - a launch pad, a trampoline, a giant fan, a crate stack, a wrecking ball, a spinning sweeper arm and a train
- A park with trees, rocks, a picnic table, a café table and chairs, a grill, barrels, balls and a push cart. Its lawn sits on a raised dirt edge with grass hanging over it, and its big rocks are mossy boulders.
- A building site at the south edge of the plaza: a brick wall going up, a sawhorse with a plank, a pallet of bricks, a toolbox, cones and a sign. A pile of parcels by the door.
- A physics test track:
  - ice, concrete and rubber ramps, each with its own friction
  - real steps, and a lift that rides up to a high deck
- A gym with a hanging punching bag and a seesaw.
- A town just south of the plaza, along a path over the grass:
  - a grid of streets with lane lines, zebra crossings, pavements, street lamps and parked cars
  - about 50 buildings of stone, brick and glass, taller towards the middle of town, with shop fronts at street level, roofs with plant rooms, and setbacks on the tallest; the tower in the middle is 168 m with a mast on top
  - you can walk the streets and run into the walls; anything thrown hard enough can land on a roof
  - a gas station on the first street in, to the west, with pumps, a shop and an attendant
  - a research lab, the first building on the left as you come into town, with ten scientists at work inside
- A World Cup stadium two miles south of the town, down its own road, with a live match (see below).
- The world is three times as wide as before: trees spread much further out, the hills sit far back in the haze, you can see about twice as far, and the railway runs a long way in both directions.
- Loose props have real weight, friction and bounce. Balls bounce, barrels thud, and chairs slide further on ice than on rubber.

### How it looks and runs

- Natural sunlight with soft shadows that don't flicker, plus soft light from the sky.
- The town is bright at street level: more light from the sky, lighter asphalt, glass and shop fronts. The tall towers cast no shadow, because theirs only reached the ground near you and slid along the street as you walked.
- Things darken where they meet the ground, and there are contact shadows under feet and props.
- Rounded trees that sway in the wind, drifting clouds, and dust from running feet and falls.
- **Cartoon grass**, built from the two grass models in `flop-lab/models/grass_kit.glb`:
  - The ground is bright painted lime with soft light and dark patches.
  - Chunky curved tufts grow in clumps across the fields and the park, with white daisies and small grey pebbles.
  - The grass sways in the wind and bends away from people and cars walking or driving through it.
  - It grows only on open grass: not on the plaza, the paths, the town or under buildings.
  - It's drawn only around the camera: full tufts up close, simpler ones further out, out to 48 m on a computer and 34 m on a phone, fading out at the edge.
  - Keeping it up to date takes about 0.02 to 0.05 ms a frame.
- Physics runs at a fixed 60 steps a second. Every frame draws each moving thing between its last two steps, so people, props and the camera glide evenly on any screen (60, 90, 120 or 144 Hz) instead of moving in small jerks.
- People, grass and trees are drawn in shared batches, and particles are recycled and drawn together. Each gun is drawn in about fifteen pieces instead of fifty.
- While the welcome card is up, everything that only appears later (the guns, their aura, the muzzle flash, blood, the cast) is drawn once out of sight, so nothing freezes the game the first time it shows up.
- The buttons don't blur the game behind them, which made phones stutter.
- Animals far enough away to be only a few pixels across (dogs past 110 m, cats past 95 m, pigeons past 70 m) aren't drawn. Lamp glows on every car are drawn together in one batch.
- The physics sorts things by their actual box outlines rather than loose spheres round them, and keeps a list of only the pairs that are touching. That roughly halves the physics time everywhere.
- **Speed fixes:**
  - A person next to a big building used to be tested against every one of the building's boxes on every step (the stadium's stands are up to 91 boxes). Now only the boxes near them are tested. This gives exactly the same contacts, and each physics step takes about a quarter less time in town, about a third less in the lab and about half at the stadium.
  - Everyone used to be drawn twice a frame (once for the picture and once for its shadow), even far behind the camera. Now people out of view are skipped. In town that halves the triangles drawn.
  - The stadium's crowd of walkers only casts shadows when you're near it.
  - **People far from you move without the body physics.** Anyone calmly walking or sitting more than about 20 to 26 m away still walks, turns and works, but skips the ragdoll sums. They turn solid again when you come near, or when a shot, a blast, a car or anything fast comes their way. Each person in the town and on the plaza rests completely beyond 130 m, and dogs, cats and pigeons beyond 75 m.
  - Fruit, goods, trees, railway sleepers and street lamps out of view or far away aren't drawn, and far-off fruit uses a simpler shape.
  - The store works out its customers' walking routes a little at a time.
  - With a computer's processor slowed four times to act like a phone, the game used to fall into slow motion in the lab and at the stadium (it ran at 73 to 81% speed). Now it keeps up (98 to 99%).
- **Lighter drawing, the same picture** (`FAST` in the code). Checked by comparing pictures with it on and off, looking six ways in eleven places: at most about 0.1% of the picture differs.
  - Nearly all of the 3,250 things in the world stand still. A thing that hasn't moved keeps its place instead of having it worked out again every frame, and while it is out of view it is left out of the drawing list altogether.
  - Things that would be a dot of a pixel or two, the furniture inside a building you are far from, and anything on the horizon that the haze hides completely aren't drawn. The busiest views went from around 600 to 700 separate drawings to 250 to 400.
  - On a phone the shadows are drawn again every second frame.
  - Shadows under people and things are worked out only within 70 m of the camera, and the store's customers are thought about less often while you're far away.
  - Together, the browser's own work for each frame dropped by 6 to 32% depending on the place, even with 110 more people in the world.
- **A sharp picture.** On a phone with three dots per screen point the game starts at 2 and goes up to 2.5, close to the most the screen can show. Softer is only ever a trial: if the frames don't come quicker for it, the sharp picture comes straight back, and it waits longer before it tries again. It stays at 1.5 or more, or 1.25 when the graphics chip can't manage 28 frames a second. Tablets are held to about 3.6 million dots.
- **Crisper pictures on things.** Textures are picked a step finer than usual, and people's half a step finer again, which takes away the white and green specks along the seams of clothes and hair. The road and pavement have little stones instead of smudges. Shadow maps are 1536 dots across on a phone, 2048 on a computer.
- **Nothing drawn through anything else.** Flat floors no longer cover the mats, lines and kerbs lying on them when seen from far off, and walls, bands and window frames that lay in exactly the same place (the gas station, the lab, the store, the billboards, the steps) no longer flicker.
