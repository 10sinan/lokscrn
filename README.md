<div align="center">

# Lokscrn

### Ekran, olduğu yerde kilitlensin.

Masaüstün yerinde kalır ve bulanıklaşır. Saat ortaya uçar. Parolanı üstteki adaya yazarsın.<br>
<sub><i>A GNOME lock screen that stays in place: the desktop blurs, the clock flies to the centre, the island takes your password.</i></sub>

![GNOME Shell 50](https://img.shields.io/badge/GNOME_Shell-50-4a86cf?style=flat-square&logo=gnome&logoColor=white) ![Lisans](https://img.shields.io/badge/lisans-GPL--3.0-5ee6b5?style=flat-square)

<img src="docs/img/demo.gif" width="840" alt="Ekran kilitleniyor, parola yazılıyor ve masaüstü geri geliyor">

</div>

<table>
<tr>
<td width="50%" align="center"><img src="docs/img/locked.png" alt="Kilitli ekran: ortada saat, adada tarih"><br><sub>Kilitliyken adada tarih durur.</sub></td>
<td width="50%" align="center"><img src="docs/img/password.png" alt="Ada açılmış, içinde parola alanı var"><br><sub>Bir tuşa basınca ada parola alanına açılır.</sub></td>
</tr>
</table>

## Kurulum

GNOME Shell **50** gerekir.

1. [Son sürümden](https://github.com/10sinan/lokscrn/releases/latest) `lokscrn@10sinan.github.io.shell-extension.zip` dosyasını indir.
2. İndirdiğin klasörde kur:

   ```bash
   gnome-extensions install --force lokscrn@10sinan.github.io.shell-extension.zip
   ```

3. Oturumu bir kez kapatıp aç, sonra etkinleştir:

   ```bash
   gnome-extensions enable lokscrn@10sinan.github.io
   ```

Denemek için <kbd>Super</kbd>+<kbd>L</kbd>. Güncellemek için 2. adımı yeni zip'le tekrarla, sonra oturumu kapatıp aç.

Kaldırmak için: `gnome-extensions uninstall lokscrn@10sinan.github.io`

## Ayarlar

Uzantılar uygulamasından ya da `gnome-extensions prefs lokscrn@10sinan.github.io` ile:

| Ayar | Seçenekler |
|---|---|
| Saat boyu | küçük, **orta**, büyük |
| Saat düzeni | **yan yana**, alt alta |
| Tarih | **adada**, saatin altında, saatin yanında |
| Bulanıklık gücü | 50–100 (**60**) |
| Animasyon hızı | %50–200 (**%100**) |

Kalın olanlar varsayılandır. GNOME'da animasyonlar kapalıysa ekran animasyonsuz kilitlenir.

[Damla](https://github.com/10sinan/damla) kuruluysa her şey onun ortadaki adasından başlar (görsellerdeki gibi). Kurulu değilse paneldeki saatten başlar.

## Bilmen gerekenler

- **Kilidi ve parola denetimini GNOME yapar.** Lokscrn yalnızca görünümü değiştirir, yazdığın parolaya bakmaz.
- **Bir şey ters giderse** Lokscrn çekilir ve GNOME'un kendi kilit ekranı gelir. Oturum kilitli kalır.
- **Arkada görünen, bulanık masaüstündür.** Normal boydaki yazılar okunmaz, ama pencerelerin yeri ve renkleri seçilebilir.
- **Bildirimler kilit ekranında gösterilmez.**
- **Elle kilitleyince** ekran, 10 saniye hiçbir şeye dokunmazsan kararır.

Sorun mu var? [Bildir](https://github.com/10sinan/lokscrn/issues). `journalctl --user -b | grep lokscrn` çıktısını da eklersen işimiz kolaylaşır.

## Geliştirme

- `extension/` eklenti, `po/` çeviriler
- `npm test` animasyon ve yerleşim hesapları
- `npm run test:session` atılabilir GNOME oturumlarını sahte bir giriş hizmetiyle kilitleyip açar. `PACK=dist/….zip` verilirse hazır paketi sınar.
- `npm run pack` paketi `dist/` içine üretir ve denetler
- `tools/session/demo.sh` bu sayfadaki görselleri yeniden çeker

Lisans: [GPL-3.0](LICENSE)
