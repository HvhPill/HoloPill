#define AppName "HoloPill"
#ifndef AppVersion
  #define AppVersion "3.0.5"
#endif
#define AppPublisher "HvhPill"

[Setup]
AppId={{8D2B0D42-97E2-4D4C-952D-1633B5403004}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher={#AppPublisher}
DefaultDirName={autopf}\HoloPill
DefaultGroupName=HoloPill
UninstallDisplayIcon={app}\HoloPill.exe
ArchitecturesAllowed=x64
ArchitecturesInstallIn64BitMode=x64
PrivilegesRequired=admin
OutputDir=dist
OutputBaseFilename=HoloPill-Setup-{#AppVersion}
SetupIconFile=icon.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"
Name: "russian"; MessagesFile: "compiler:Languages\Russian.isl"

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Additional icons:"; Flags: unchecked

[Files]
Source: "HoloPill.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "WebView2Loader.dll"; DestDir: "{app}"; Flags: ignoreversion
Source: "ui.html"; DestDir: "{app}"; Flags: ignoreversion
Source: "ui.js"; DestDir: "{app}"; Flags: ignoreversion
Source: "extras.js"; DestDir: "{app}"; Flags: ignoreversion
Source: "i18n.js"; DestDir: "{app}"; Flags: ignoreversion
Source: "language-menu.js"; DestDir: "{app}"; Flags: ignoreversion
Source: "appearance.js"; DestDir: "{app}"; Flags: ignoreversion
Source: "fusion.js"; DestDir: "{app}"; Flags: ignoreversion
Source: "fusion-i18n.js"; DestDir: "{app}"; Flags: ignoreversion
Source: "ui.css"; DestDir: "{app}"; Flags: ignoreversion
Source: "theme.css"; DestDir: "{app}"; Flags: ignoreversion
Source: "design.css"; DestDir: "{app}"; Flags: ignoreversion
Source: "appearance.css"; DestDir: "{app}"; Flags: ignoreversion
Source: "fusion.css"; DestDir: "{app}"; Flags: ignoreversion
Source: "assets\*"; DestDir: "{app}\assets"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "nova\*"; DestDir: "{app}\nova"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "LICENSE"; DestDir: "{app}"; Flags: ignoreversion
Source: "LICENSE-json.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "LICENSE-Synchro-Nova.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "LICENSE-tweak-catalog.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "LICENSE-WebView2.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "NOTICE.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "dist\MicrosoftEdgeWebView2Setup.exe"; DestDir: "{tmp}"; Flags: deleteafterinstall

[Icons]
Name: "{group}\HoloPill"; Filename: "{app}\HoloPill.exe"
Name: "{autodesktop}\HoloPill"; Filename: "{app}\HoloPill.exe"; Tasks: desktopicon

[Run]
Filename: "{tmp}\MicrosoftEdgeWebView2Setup.exe"; Parameters: "/silent /install"; StatusMsg: "Installing Microsoft Edge WebView2 Runtime..."; Flags: waituntilterminated runhidden
Filename: "{app}\HoloPill.exe"; Description: "Launch HoloPill"; Flags: postinstall nowait skipifsilent

