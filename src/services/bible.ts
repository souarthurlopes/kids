import AsyncStorage from "@react-native-async-storage/async-storage";
import { createBibleClient } from "./bibleClient";
export const bibleClient = createBibleClient({ storage: AsyncStorage });
