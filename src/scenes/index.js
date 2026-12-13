// Scene list. Owned by T0; later tasks edit only their own scene files.
import Boot from "./Boot.js";
import Title from "./Title.js";
import Town from "./Town.js";
import World from "./World.js";
import Battle from "./Battle.js";
import Tavern from "./Tavern.js";
import Shop from "./Shop.js";
import Status from "./Status.js";
import Quest from "./Quest.js";

export const scenes = [Boot, Title, Quest, Town, World, Battle, Tavern, Shop, Status];
