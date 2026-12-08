using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using UnityEngine.EventSystems;

namespace Runner
{
    public sealed class MainMenu : MonoBehaviour
    {
        const float W = 928, H = 1648;
        static readonly Color Navy = new Color32(24, 30, 48, 255);
        static readonly Color Gold = new Color32(255, 192, 67, 255);
        static readonly Color Cream = new Color32(255, 245, 218, 255);
        readonly Dictionary<string, Sprite> sprites = new Dictionary<string, Sprite>();
        RectTransform safe, design, modal;
        Image portrait;
        Font font;
        bool female, sound;
        Rect lastSafe;
        Vector2Int lastSize;

        void Awake()
        {
            Application.targetFrameRate = 60;
            Screen.orientation = ScreenOrientation.Portrait;
            female = PlayerPrefs.GetInt("runner.hero", 0) == 1;
            sound = PlayerPrefs.GetInt("runner.sound", 1) == 1;
            AudioListener.volume = sound ? 1 : 0;
            font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            var root = new GameObject("Runner UI", typeof(RectTransform), typeof(Canvas), typeof(CanvasScaler), typeof(GraphicRaycaster));
            root.transform.SetParent(transform, false);
            root.GetComponent<Canvas>().renderMode = RenderMode.ScreenSpaceOverlay;
            var scaler = root.GetComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(W,H);
            scaler.matchWidthOrHeight = .5f;
            var canvas = root.GetComponent<RectTransform>();
            var outer = Stretch("Outer background", canvas);
            var backdrop = outer.gameObject.AddComponent<Image>();
            backdrop.sprite = Art("city-background");
            backdrop.color = backdrop.sprite ? Color.white : Navy;
            backdrop.raycastTarget = false;
            var fit = outer.gameObject.AddComponent<AspectRatioFitter>();
            fit.aspectRatio = W / H;
            fit.aspectMode = AspectRatioFitter.AspectMode.EnvelopeParent;
            safe = Stretch("Safe area", canvas);
            design = Stretch("Portrait layout", safe);
            var layout = design.gameObject.AddComponent<AspectRatioFitter>();
            layout.aspectRatio = W / H;
            layout.aspectMode = AspectRatioFitter.AspectMode.FitInParent;
            if (!FindFirstObjectByType<EventSystem>())
                new GameObject("EventSystem", typeof(EventSystem), typeof(StandaloneInputModule));
            RefreshSafeArea();
            BuildHome();
        }

        void Update()
        {
            if (Screen.safeArea != lastSafe || lastSize.x != Screen.width || lastSize.y != Screen.height)
                RefreshSafeArea();
            if (modal && Input.GetKeyDown(KeyCode.Escape)) CloseModal();
        }

        void RefreshSafeArea()
        {
            if (Screen.width == 0 || Screen.height == 0) return;
            lastSafe = Screen.safeArea;
            lastSize = new Vector2Int(Screen.width, Screen.height);
            safe.anchorMin = new Vector2(lastSafe.xMin / Screen.width, lastSafe.yMin / Screen.height);
            safe.anchorMax = new Vector2(lastSafe.xMax / Screen.width, lastSafe.yMax / Screen.height);
            safe.offsetMin = safe.offsetMax = Vector2.zero;
        }

        Sprite Art(string name)
        {
            if (sprites.TryGetValue(name, out var existing)) return existing;
            var tex = Resources.Load<Texture2D>("RunnerArt/" + name);
            if (!tex) { Debug.LogWarning("Missing Runner artwork: " + name); sprites[name] = null; return null; }
            var sprite = Sprite.Create(tex, new Rect(0,0,tex.width,tex.height), new Vector2(.5f,.5f));
            sprites[name] = sprite;
            return sprite;
        }

        static RectTransform Stretch(string name, Transform parent)
        {
            var r = new GameObject(name, typeof(RectTransform)).GetComponent<RectTransform>();
            r.SetParent(parent, false);
            r.anchorMin = Vector2.zero; r.anchorMax = Vector2.one;
            r.offsetMin = r.offsetMax = Vector2.zero;
            return r;
        }

        // Rectangles use coordinates from the 928 x 1648 reference, top-left origin.
        static RectTransform Place(string name, RectTransform parent, float x,float y,float w,float h)
        {
            var r = Stretch(name,parent);
            r.anchorMin = new Vector2(x/W, 1-(y+h)/H);
            r.anchorMax = new Vector2((x+w)/W, 1-y/H);
            r.offsetMin = r.offsetMax = Vector2.zero;
            return r;
        }

        Image Picture(string name, RectTransform parent, float x,float y,float w,float h, string asset, Color fallback)
        {
            var image = Place(name,parent,x,y,w,h).gameObject.AddComponent<Image>();
            image.sprite = string.IsNullOrEmpty(asset) ? null : Art(asset);
            image.color = image.sprite ? Color.white : fallback;
            image.raycastTarget = false;
            return image;
        }

        Text Label(string name, RectTransform parent,float x,float y,float w,float h,string value,int size,Color color)
        {
            var t = Place(name,parent,x,y,w,h).gameObject.AddComponent<Text>();
            t.font = font; t.text = value; t.fontSize = size; t.fontStyle = FontStyle.Bold;
            t.color = color; t.alignment = TextAnchor.MiddleCenter;
            t.resizeTextForBestFit = true; t.resizeTextMinSize = 12; t.resizeTextMaxSize = size;
            t.raycastTarget = false;
            return t;
        }

        Button ActionButton(string name,RectTransform parent,float x,float y,float w,float h,string asset,string fallback,Action action)
        {
            var image = Picture(name,parent,x,y,w,h,asset,Navy);
            image.raycastTarget = true;
            var button = image.gameObject.AddComponent<Button>();
            button.targetGraphic = image;
            var colors = button.colors; colors.highlightedColor = new Color(.96f,.94f,.85f);
            colors.pressedColor = new Color(.7f,.7f,.7f);
            colors.selectedColor = Color.white; colors.fadeDuration = .09f;
            button.colors = colors;
            button.onClick.AddListener(() => action());
            var navigation = button.navigation; navigation.mode = Navigation.Mode.None; button.navigation = navigation;
            if (!image.sprite) Label("Label",image.rectTransform,0,0,W,H,fallback,42,Cream);
            return button;
        }

        void BuildHome()
        {
            Picture("Hero illustration",design,0,0,W,H,"menu-background",Navy);
            Picture("Health gold frame",design,62,46,286,70,null,Gold);
            Picture("Health navy inset",design,67,51,276,60,null,Navy);
            portrait = Picture("Selected hero",design,15,27,110,111,female ? "female" : "male",Gold);
            for (int i=0;i<3;i++) {
                var heart = Picture("Heart "+(i+1),design,133+i*52,57,50,46,"heart",Navy);
                if (!heart.sprite) Label("Heart label",heart.rectTransform,0,0,W,H,"♥",42,Color.red);
            }
            Picture("Coin frame",design,690,43,214,59,null,Gold);
            Picture("Coin inset",design,694,47,206,51,null,Navy);
            Picture("Coin",design,650,31,82,82,"coin",Gold);
            Label("Coin total",design,733,46,107,52,"0",38,Color.white);
            ActionButton("Coin information",design,844,44,60,56,"plus","+",ShowCoins);
            ActionButton("Settings",design,827,134,83,80,"settings","Settings",ShowSettings);
            ActionButton("Play",design,173,1098,582,148,"play","Play",ShowMission);
            ActionButton("Characters",design,254,1270,418,110,"characters","Characters",ShowCharacters);
            Picture("Stage shelf",design,0,1401,W,247,null,new Color(.06f,.08f,.14f,.82f));
            ActionButton("Stage 1",design,136,1426,192,162,"stage-1","Stage 1",ShowMission);
            Label("Next arrow 1",design,338,1464,43,80,"›",55,Cream);
            ActionButton("Stage 2",design,384,1432,172,150,"stage-2","Locked",() => ShowLocked(2));
            Label("Next arrow 2",design,566,1464,43,80,"›",55,Cream);
            ActionButton("Stage 3",design,613,1432,171,150,"stage-3","Locked",() => ShowLocked(3));
            if (!Art("menu-background")) Label("Artwork notice",design,100,410,728,340,"Runner\nImport the supplied artwork pack to see the reference design.",43,Cream);
        }

        void CloseModal()
        {
            if (!modal) return;
            modal.gameObject.SetActive(false);
            Destroy(modal.gameObject);
            modal = null;
        }

        void OpenModal(string heading)
        {
            CloseModal();
            modal = Stretch("Modal",design);
            var shade = modal.gameObject.AddComponent<Image>(); shade.color = new Color(0,0,0,.78f);
            Picture("Gold frame",modal,65,485,798,680,null,Gold);
            Picture("Dialog panel",modal,71,491,786,668,null,Navy);
            Label("Title",modal,95,528,738,100,heading,54,Cream);
            ActionButton("Close",modal,219,1033,490,90,null,"Close",CloseModal);
        }

        void ShowCharacters()
        {
            OpenModal("Choose your hero");
            Picture("Male hero",modal,154,675,220,220,"male",Gold);
            Picture("Female hero",modal,554,675,220,220,"female",Gold);
            ActionButton("Select male",modal,124,917,280,82,null,female ? "Select" : "Selected",() => SelectHero(false));
            ActionButton("Select female",modal,524,917,280,82,null,female ? "Selected" : "Select",() => SelectHero(true));
        }

        void SelectHero(bool selectFemale)
        {
            female = selectFemale;
            PlayerPrefs.SetInt("runner.hero",female ? 1 : 0);
            PlayerPrefs.Save();
            portrait.sprite = Art(female ? "female" : "male");
            CloseModal();
        }

        void ShowSettings()
        {
            OpenModal("Settings");
            Label("Sound description",modal,120,652,688,100,"Master audio volume",39,Cream);
            ActionButton("Toggle audio",modal,219,780,490,110,null,sound ? "Sound: On" : "Sound: Off",() => {
                sound = !sound;
                AudioListener.volume = sound ? 1 : 0;
                PlayerPrefs.SetInt("runner.sound",sound ? 1 : 0);
                PlayerPrefs.Save();
                ShowSettings();
            });
            Label("Version",modal,170,910,588,75,"Menu prototype • v0.1",29,Cream);
        }

        void ShowMission()
        {
            OpenModal("Stage 1");
            Picture("Stage preview",modal,339,642,250,210,"stage-1",Gold);
            Label("Mission description",modal,116,864,696,145,"Addis Ababa\nGameplay is not included in this menu prototype.",35,Cream);
        }

        void ShowLocked(int stage)
        {
            OpenModal("Stage "+stage+" locked");
            Label("Lock explanation",modal,128,670,672,280,"This stage is planned for a later gameplay milestone.",43,Cream);
        }

        void ShowCoins()
        {
            OpenModal("Coins");
            Label("Coin explanation",modal,128,670,672,280,"Your balance: 0\nCoin rewards and purchases are not implemented yet.",43,Cream);
        }

        void OnDestroy()
        {
            foreach (var sprite in sprites.Values) if (sprite) Destroy(sprite);
        }
    }
}
