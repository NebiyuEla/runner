# Runner — Unity mobile game

Portrait 2D mobile menu prototype inspired by the supplied Addis Ababa reference. Unity 6.0 LTS (6000.0.62f1), built-in rendering and uGUI. No backend or paid assets.

## Open
1. Clone this repository.
2. Extract the supplied `runner-art.zip` into the repository root; it adds `Assets/Resources/RunnerArt/`.
3. Open the root project in Unity Hub with Unity 6.0 LTS (Android Build Support recommended).
4. Select **Runner > Set Up Main Menu** from the Unity editor toolbar. This creates and opens the menu scene.
5. Set Game view to a portrait 9:16 or mobile device resolution, then press Play.

The artwork is split into a clean city/hero backdrop and individual UI sprites cropped from the owner's reference. The canvas fits the safe area on different portrait screens. The Play, Characters, Settings, coin information and stage cards have separate interactive controls. Hero choice and master audio setting are stored locally.

The coin balance starts at zero. No purchases, gameplay, progression, rigged character animation, or store release are implemented. Play opens the Stage 1 briefing. Without the artwork pack the app displays a functional fallback layout. Unity compilation and device testing are still required.

## Android
Use File > Build Profiles, select Android, add the generated MainMenu scene and build to a connected device. No signing credentials are included.
