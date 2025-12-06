# MasterClass Dual Subtitles Chrome Extension

A Chrome extension that displays two subtitle tracks simultaneously on MasterClass videos. Perfect for language learners who want to see both English and their native language at the same time!

## Features

- 🎬 Display two subtitle tracks at once (e.g., English + Chinese)
- 🔄 Easily swap primary and secondary languages
- 📏 Adjustable font size (Small, Medium, Large, X-Large)
- 🎨 Adjustable opacity
- 💾 Settings are saved and persist across sessions
- ⚡ Works with MasterClass's video player

## Installation

### From Source (Developer Mode)

1. **Download or clone this repository**
   ```bash
   git clone https://github.com/yourusername/twoCC.git
   ```

2. **Open Chrome Extensions page**
   - Navigate to `chrome://extensions/` in Chrome
   - Or go to Menu → More Tools → Extensions

3. **Enable Developer Mode**
   - Toggle the "Developer mode" switch in the top right corner

4. **Load the extension**
   - Click "Load unpacked"
   - Select the `twoCC` folder containing `manifest.json`

5. **The extension is now installed!**
   - You should see the extension icon in your toolbar
   - Pin it for easy access

## Usage

1. **Go to MasterClass** and start playing any video

2. **Enable subtitles** in the video player (the extension needs subtitle tracks to be available)

3. **Click the extension icon** in your toolbar

4. **Select your languages**
   - Primary (Top): The main language (e.g., English)
   - Secondary (Bottom): The secondary language (e.g., Chinese)

5. **Customize appearance**
   - Adjust font size as needed
   - Change opacity for better visibility

6. **Toggle on/off** using the switch at the top

## How It Works

The extension intercepts the subtitle tracks available in the MasterClass video player and displays them in a custom overlay. It:

1. Detects when you're on a MasterClass video page
2. Finds all available subtitle/caption tracks
3. Hides the native subtitle display
4. Shows both selected languages in a styled overlay at the bottom of the video

## Supported Languages

The extension works with any subtitle languages available on MasterClass, including:
- English
- Chinese (中文)
- Spanish (Español)
- French (Français)
- German (Deutsch)
- Japanese (日本語)
- Korean (한국어)
- Portuguese (Português)
- Italian (Italiano)
- Russian (Русский)
- And more...

## Troubleshooting

### Subtitles not appearing?

1. Make sure you've enabled subtitles in the MasterClass video player first
2. Refresh the page after installing the extension
3. Check that the extension is enabled (toggle should be on)

### Wrong language showing?

- Use the popup to select the correct languages
- Click the swap button to reverse primary/secondary

### Extension not working on a video?

- Some videos may not have multiple subtitle tracks available
- The extension works best when the video has at least 2 subtitle options

## Files Structure

```
twoCC/
├── manifest.json      # Extension configuration
├── content.js         # Main script that runs on MasterClass pages
├── popup.html         # Settings popup UI
├── popup.js           # Popup functionality
├── styles.css         # Subtitle styling
├── icons/             # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md          # This file
```

## Privacy

This extension:
- Only runs on masterclass.com
- Does not collect any personal data
- Does not make any external network requests
- Stores settings locally using Chrome's sync storage

## Contributing

Feel free to open issues or submit pull requests if you have suggestions for improvements!

## License

MIT License - feel free to use and modify as needed.

---

**Enjoy learning with dual subtitles! 🎓🌍**
