// Abbiegen und Wenden per Tipp: löst am Zwift-PC die Eingaben aus, die Zwift dafür kennt
// (Pfeiltasten links/rechts, unten = Wenden). Das ist die einzige Stelle, an der das Navi nicht nur
// liest: Es drückt eine Taste bzw. klickt, so als säße man selbst am PC. An Zwifts Server geht nichts.
// Ausgelöst wird nur, wenn Zwift das aktive Fenster ist; sonst landete die Eingabe in einem anderen
// Programm. Unter Windows drückt ein PowerShell-Helfer die Tasten, unter macOS ein kleiner
// Swift-Helfer. Der braucht die Bedienungshilfen-Freigabe; fehlt sie, bleibt das Abbiegen aus.
//
// Fährt man in Zwift eine Route, zeigt Zwift an Kreuzungen nur den Pfeil der Route; die anderen
// Abzweigungen erscheinen erst nach einem Mausklick auf diesen Pfeil, Pfeiltasten allein wirken
// dann nicht. Deshalb kann man dem Navi einmal zeigen, wo dieser Pfeil im Zwift-Fenster liegt
// (Mauszeiger darauf legen, im Navi "Position übernehmen"). Danach klickt das Navi beim Abbiegen
// erst dort hin und drückt dann die Pfeiltaste. Der Mauszeiger springt danach zurück.
import {spawn, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {tx} from './i18n.mjs';

// Virtueller Tastencode, Scancode, Haltedauer in ms. Wenden verlangt in Zwift einen langen Druck.
const KEYS = {left: [37, 0x4b, 120], right: [39, 0x4d, 120], uturn: [40, 0x50, 2300]};
// macOS: CGKeyCode (Pfeil links/rechts/unten); der Scancode wird dort nicht gebraucht.
const KEYS_MAC = {left: [123, 0, 120], right: [124, 0, 120], uturn: [125, 0, 2300]};

// Kleines Hilfsprogramm in PowerShell, das dauerhaft läuft und je Zeile einen Auftrag ausführt:
//   K vk scan halten [klickX klickY]   Taste drücken, vorher optional an relativer Stelle klicken
//   P                                  Mauszeiger relativ zum Zwift-Fenster melden
const HELPER = `
Add-Type -Namespace Navi -Name Win -MemberDefinition '
[StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
[StructLayout(LayoutKind.Sequential)] public struct PT { public int X, Y; }
[DllImport("user32.dll")] public static extern System.IntPtr GetForegroundWindow();
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(System.IntPtr h, out uint pid);
[DllImport("user32.dll")] public static extern bool GetClientRect(System.IntPtr h, out RECT r);
[DllImport("user32.dll")] public static extern bool ClientToScreen(System.IntPtr h, ref PT p);
[DllImport("user32.dll")] public static extern bool GetCursorPos(out PT p);
[DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
[DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, uint d, System.UIntPtr e);
[DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, System.UIntPtr extra);'
function ZwiftRect($h) {
  $r = New-Object Navi.Win+RECT; [void][Navi.Win]::GetClientRect($h, [ref]$r)
  $o = New-Object Navi.Win+PT; [void][Navi.Win]::ClientToScreen($h, [ref]$o)
  return @($o.X, $o.Y, ($r.R - $r.L), ($r.B - $r.T))
}
[Console]::Out.WriteLine('ready')
while ($true) {
  $l = [Console]::In.ReadLine()
  if ($l -eq $null) { break }
  $a = $l.Split(' ')
  if ($a[0] -eq 'P') {
    $z = Get-Process ZwiftApp -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
    if (-not $z) { [Console]::Out.WriteLine('no:') ; continue }
    $w = ZwiftRect $z.MainWindowHandle
    $c = New-Object Navi.Win+PT; [void][Navi.Win]::GetCursorPos([ref]$c)
    if ($w[2] -le 0 -or $w[3] -le 0) { [Console]::Out.WriteLine('no:'); continue }
    $rx = ($c.X - $w[0]) / $w[2]; $ry = ($c.Y - $w[1]) / $w[3]
    [Console]::Out.WriteLine(('pos:{0} {1}' -f $rx.ToString([Globalization.CultureInfo]::InvariantCulture), $ry.ToString([Globalization.CultureInfo]::InvariantCulture)))
    continue
  }
  $h = [Navi.Win]::GetForegroundWindow(); $p = 0
  [void][Navi.Win]::GetWindowThreadProcessId($h, [ref]$p)
  $n = (Get-Process -Id $p -ErrorAction SilentlyContinue).ProcessName
  if ($n -ne 'ZwiftApp') { [Console]::Out.WriteLine("no:$n"); continue }
  if ($a.Length -ge 6) {
    $w = ZwiftRect $h
    $x = [int]($w[0] + [double]::Parse($a[4], [Globalization.CultureInfo]::InvariantCulture) * $w[2])
    $y = [int]($w[1] + [double]::Parse($a[5], [Globalization.CultureInfo]::InvariantCulture) * $w[3])
    $old = New-Object Navi.Win+PT; [void][Navi.Win]::GetCursorPos([ref]$old)
    [void][Navi.Win]::SetCursorPos($x, $y); Start-Sleep -Milliseconds 60
    [Navi.Win]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 60
    [Navi.Win]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 60
    [void][Navi.Win]::SetCursorPos($old.X, $old.Y)
    Start-Sleep -Milliseconds 350
  }
  [Navi.Win]::keybd_event([byte]$a[1], [byte]$a[2], 1, [UIntPtr]::Zero)
  Start-Sleep -Milliseconds ([int]$a[3])
  [Navi.Win]::keybd_event([byte]$a[1], [byte]$a[2], 3, [UIntPtr]::Zero)
  [Console]::Out.WriteLine('ok')
}`;

// Dasselbe Protokoll als kleines Swift-Programm für macOS. Es wird beim ersten Start in den
// Datenordner geschrieben und mit swiftc einmal übersetzt (die Quelle entscheidet über Neubau).
//   --check                            meldet 'trusted' oder 'untrusted' (Bedienungshilfen-Recht)
//   K vk scan halten [klickX klickY]   Taste drücken, vorher optional an relativer Stelle klicken
//   P                                  Mauszeiger relativ zum Zwift-Fenster melden
// Zwifts Fenster wird über die Fensterliste gefunden (größtes Fenster der Ebene 0 mit "Zwift" im
// Namen); die Koordinaten von CoreGraphics sind Punkte von oben links, dieselben wie beim Mauszeiger.
const SWIFT_HELPER = `
import AppKit
import CoreGraphics
import ApplicationServices
import Foundation

// Eine Zeile auf stdout schreiben; FileHandle schreibt sofort, ohne Puffer in der Pipe
func say(_ s: String) {
    FileHandle.standardOutput.write(Data((s + "\\n").utf8))
}

func num(_ v: Any?) -> CGFloat? {
    if let n = v as? NSNumber { return CGFloat(n.doubleValue) }
    if let d = v as? Double { return CGFloat(d) }
    return nil
}

// Größtes sichtbares Zwift-Fenster (Ebene 0), sonst nil
func zwiftRect() -> CGRect? {
    let opts: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
    guard let list = CGWindowListCopyWindowInfo(opts, kCGNullWindowID) as? [[String: Any]] else { return nil }
    var best: CGRect? = nil
    var bestArea: CGFloat = -1
    for w in list {
        guard let layer = w[kCGWindowLayer as String] as? Int, layer == 0 else { continue }
        guard let owner = w[kCGWindowOwnerName as String] as? String, owner.lowercased().contains("zwift") else { continue }
        guard let b = w[kCGWindowBounds as String] as? [String: Any] else { continue }
        guard let x = num(b["X"]), let y = num(b["Y"]), let wd = num(b["Width"]), let ht = num(b["Height"]) else { continue }
        if wd <= 0 || ht <= 0 { continue }
        let r = CGRect(x: x, y: y, width: wd, height: ht)
        let area = wd * ht
        if area > bestArea { bestArea = area; best = r }
    }
    return best
}

// Ist Zwift ganz vorn? Name des Vordergrundprogramms für 'no:<Name>'
func frontApp() -> (Bool, String) {
    guard let app = NSWorkspace.shared.frontmostApplication else { return (false, "") }
    let name = app.localizedName ?? ""
    let exe = app.executableURL?.lastPathComponent ?? ""
    let bundle = app.bundleURL?.lastPathComponent ?? ""
    let all = (name + " " + exe + " " + bundle).lowercased()
    let shown = !name.isEmpty ? name : (!exe.isEmpty ? exe : (bundle.isEmpty ? "?" : bundle))
    return (all.contains("zwift"), shown)
}

func postKey(_ code: CGKeyCode, _ down: Bool) {
    let source = CGEventSource(stateID: .hidSystemState)
    if let e = CGEvent(keyboardEventSource: source, virtualKey: code, keyDown: down) {
        e.flags = []
        e.post(tap: .cghidEventTap)
    }
}

func postMouse(_ type: CGEventType, _ p: CGPoint) {
    let source = CGEventSource(stateID: .hidSystemState)
    if let e = CGEvent(mouseEventSource: source, mouseType: type, mouseCursorPosition: p, mouseButton: .left) {
        e.setIntegerValueField(.mouseEventClickState, value: 1)
        e.post(tap: .cghidEventTap)
    }
}

// Klick an relativer Stelle im Fenster; der Mauszeiger kommt danach zurück
func clickAt(_ r: CGRect, _ rx: Double, _ ry: Double) {
    let p = CGPoint(x: r.minX + CGFloat(rx) * r.width, y: r.minY + CGFloat(ry) * r.height)
    let old = CGEvent(source: nil)?.location ?? p
    _ = CGWarpMouseCursorPosition(p)
    postMouse(.mouseMoved, p)
    Thread.sleep(forTimeInterval: 0.06)
    postMouse(.leftMouseDown, p)
    Thread.sleep(forTimeInterval: 0.06)
    postMouse(.leftMouseUp, p)
    Thread.sleep(forTimeInterval: 0.06)
    _ = CGWarpMouseCursorPosition(old)
    postMouse(.mouseMoved, old)
    Thread.sleep(forTimeInterval: 0.35)
}

if CommandLine.arguments.contains("--check") {
    say(AXIsProcessTrusted() ? "trusted" : "untrusted")
    exit(0)
}

say("ready")
while let raw = readLine() {
    let line = raw.trimmingCharacters(in: .whitespacesAndNewlines)
    if line.isEmpty { continue }
    let a = line.split(whereSeparator: { $0.isWhitespace }).map(String.init)
    if a.isEmpty { continue }
    if !AXIsProcessTrusted() { say("error"); continue }
    if a[0] == "P" {
        guard let r = zwiftRect(), r.width > 0, r.height > 0 else { say("no:"); continue }
        let p = CGEvent(source: nil)?.location ?? .zero
        let rx = Double((p.x - r.minX) / r.width)
        let ry = Double((p.y - r.minY) / r.height)
        say("pos:\\(round(rx * 10000) / 10000) \\(round(ry * 10000) / 10000)")
        continue
    }
    if a[0] == "K" {
        guard a.count >= 4, let vk = UInt16(a[1]), let hold = Int(a[3]) else { say("error"); continue }
        let (front, name) = frontApp()
        if !front { say("no:" + name); continue }
        if a.count >= 6, let rx = Double(a[4]), let ry = Double(a[5]), let r = zwiftRect(), r.width > 0, r.height > 0 {
            clickAt(r, rx, ry)
        }
        postKey(CGKeyCode(vk), true)
        Thread.sleep(forTimeInterval: Double(max(0, hold)) / 1000.0)
        postKey(CGKeyCode(vk), false)
        say("ok")
        continue
    }
    say("error")
}
`;

// Swift-Helfer im Datenordner vorbereiten: Quelle schreiben, einmal mit swiftc übersetzen, bei
// geänderter Quelle neu bauen. Gibt den Pfad des Programms oder null zurück (nie werfen).
function prepareMacHelper(configFile) {
    try {
        const dir = path.join(path.dirname(configFile), 'steer-mac');
        fs.mkdirSync(dir, {recursive: true});
        const srcFile = path.join(dir, 'main.swift');
        const bin = path.join(dir, 'helper');
        const stamp = path.join(dir, 'source.sha256');
        const hash = createHash('sha256').update(SWIFT_HELPER).digest('hex');
        let have = '';
        try { have = fs.readFileSync(stamp, 'utf8').trim(); } catch { /* noch nie gebaut */ }
        if (!fs.existsSync(bin) || have !== hash) {
            fs.writeFileSync(srcFile, SWIFT_HELPER);
            const tmp = bin + '.tmp';
            try { fs.rmSync(tmp, {force: true}); } catch { /* egal */ }
            const swiftc = fs.existsSync('/usr/bin/swiftc') ? '/usr/bin/swiftc' : 'swiftc';
            const r = spawnSync(swiftc, ['-O', '-swift-version', '5', '-o', tmp, srcFile], {encoding: 'utf8', timeout: 120000, maxBuffer: 4 << 20});
            if (r.error || r.status !== 0 || !fs.existsSync(tmp)) {
                try { fs.rmSync(tmp, {force: true}); } catch { /* egal */ }
                return null;
            }
            fs.renameSync(tmp, bin);
            fs.writeFileSync(stamp, hash);
        }
        return bin;
    } catch { return null; }
}

export class Steer {
    constructor(configFile) {
        this.configFile = configFile;
        this.proc = null;
        this.waiting = [];
        this.busy = Promise.resolve();
        this.arrow = null; // Lage des Zwift-Routenpfeils im Fenster, {x, y} als Anteil 0..1
        try { this.arrow = JSON.parse(fs.readFileSync(configFile, 'utf8')).arrow || null; } catch { /* noch nicht eingerichtet */ }
        this.macBin = null;
        this.why = null; // warum available false ist (macOS: 'untrusted' | 'build')
        if (process.platform === 'darwin') {
            this.available = false;
            try {
                const bin = prepareMacHelper(configFile);
                if (!bin) this.why = 'build';
                else {
                    this.macBin = bin;
                    const r = spawnSync(bin, ['--check'], {encoding: 'utf8', timeout: 15000});
                    if (r.error || r.status !== 0) this.why = 'build';
                    else if (String(r.stdout || '').trim() === 'trusted') { this.available = true; this.why = null; }
                    else this.why = 'untrusted';
                }
            } catch { this.why = 'build'; }
        } else {
            this.available = process.platform === 'win32';
        }
    }

    _start() {
        if (this.proc) return;
        if (process.platform === 'darwin') {
            if (!this.available || !this.macBin) return;
            this.proc = spawn(this.macBin, [], {stdio: ['pipe', 'pipe', 'ignore']});
        } else if (process.platform === 'win32') {
            this.proc = spawn('powershell.exe', ['-NoProfile', '-NoLogo', '-NonInteractive', '-Command', HELPER],
                {stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true});
        } else return;
        const child = this.proc;
        let buf = '';
        child.stdout.on('data', d => {
            buf += d.toString();
            let i;
            while ((i = buf.indexOf('\n')) >= 0) {
                const line = buf.slice(0, i).trim();
                buf = buf.slice(i + 1);
                if (line === 'ready') { this.ready = true; continue; }
                this.waiting.shift()?.(line);
            }
        });
        const gone = () => {
            if (this.proc !== child) return;
            this.proc = null; this.ready = false;
            for (const w of this.waiting.splice(0)) w('error');
        };
        child.on('exit', gone);
        child.on('error', gone);
        child.stdin.on('error', gone);
    }

    // Einen Auftrag an den Helfer schicken, nacheinander abgearbeitet
    _run(cmd, timeoutMs) {
        const run = () => new Promise(resolve => {
            this._start();
            if (!this.proc) return resolve('error');
            const timer = setTimeout(() => finish('timeout'), timeoutMs);
            const finish = line => { clearTimeout(timer); resolve(line); };
            this.waiting.push(finish);
            this.proc.stdin.write(cmd + '\n');
        });
        this.busy = this.busy.then(run, run);
        return this.busy;
    }

    // Grund, warum es hier nicht geht; als Eigenschaft lesbar, damit die Oberfläche ihn zeigen kann
    get reason() { return this.available ? null : this._unavailableReason(); }

    _unavailableReason(learn = false) {
        if (process.platform === 'darwin') {
            if (this.why === 'untrusted') return tx(
                'Automatik-Lenkung braucht auf dem Mac die Bedienungshilfen-Freigabe: Systemeinstellungen → Datenschutz & Sicherheit → Bedienungshilfen → Terminal (bei Start über SSH: sshd) freischalten und ZIDEKICK neu starten.',
                'Auto-steer needs Accessibility permission on the Mac: System Settings → Privacy & Security → Accessibility → allow Terminal (sshd when started over SSH) and restart ZIDEKICK.');
            return tx(
                'Der macOS-Helfer für die Automatik-Lenkung ließ sich nicht starten. Fehlen die Xcode Command Line Tools (swiftc)?',
                'The macOS helper for auto-steer could not be started. Are the Xcode Command Line Tools (swiftc) missing?');
        }
        if (learn) return tx('Geht nur unter Windows.', 'Only works on Windows.');
        return tx('Abbiegen per Tipp geht nur, wenn ZIDEKICK auf dem Windows-PC mit Zwift läuft.', 'Tap-to-turn only works when ZIDEKICK runs on the Windows PC with Zwift.');
    }

    // dir: 'left' | 'right' | 'uturn'. Liefert {ok, reason}.
    // withClick: false = nur die Taste (Zwift zeigt die Abzweigungen schon an)
    async send(dir, {withClick = true} = {}) {
        if (!this.available) return {ok: false, reason: this._unavailableReason()};
        const key = (process.platform === 'darwin' ? KEYS_MAC : KEYS)[dir];
        if (!key) return {ok: false, reason: tx('Unbekannte Richtung.', 'Unknown direction.')};
        // Links/rechts: zuerst auf den Routenpfeil klicken (falls eingerichtet), damit Zwift die Abzweigungen zeigt
        const click = withClick && dir !== 'uturn' && this.arrow ? ` ${this.arrow.x} ${this.arrow.y}` : '';
        const line = await this._run(`K ${key.join(' ')}${click}`, key[2] + 8000);
        if (line === 'ok') return {ok: true, clicked: !!click};
        if (line.startsWith('no:')) return {ok: false, fg: line.slice(3) || null, reason: tx('Zwift ist nicht das aktive Fenster am PC – dort einmal ins Zwift-Fenster klicken.', 'Zwift is not the active window on the PC – click into the Zwift window there once.')};
        return {ok: false, reason: tx('Tastendruck fehlgeschlagen.', 'Key press failed.')};
    }

    // Aktuelle Lage des Mauszeigers als Lage des Routenpfeils übernehmen
    async learnArrow() {
        if (!this.available) return {ok: false, reason: this._unavailableReason(true)};
        const line = await this._run('P', 8000);
        const m = line.match(/^pos:([-\d.]+) ([-\d.]+)$/);
        if (!m) return {ok: false, reason: tx('Zwift-Fenster nicht gefunden. Läuft Zwift?', 'Zwift window not found. Is Zwift running?')};
        const x = +m[1], y = +m[2];
        if (x < 0 || x > 1 || y < 0 || y > 1) return {ok: false, reason: tx('Der Mauszeiger liegt nicht im Zwift-Fenster.', 'The mouse pointer is not inside the Zwift window.')};
        this.arrow = {x: Math.round(x * 1e4) / 1e4, y: Math.round(y * 1e4) / 1e4};
        this._save();
        return {ok: true, arrow: this.arrow};
    }

    forgetArrow() { this.arrow = null; this._save(); return {ok: true}; }

    _save() {
        try {
            fs.mkdirSync(path.dirname(this.configFile), {recursive: true});
            fs.writeFileSync(this.configFile, JSON.stringify({arrow: this.arrow}));
        } catch { /* nur eine Bequemlichkeit */ }
    }

    stop() { try { this.proc?.stdin.end(); } catch { /* läuft nicht */ } }
}
