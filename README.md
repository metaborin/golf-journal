# わたしのゴルフ手帖

[サイトを開く](https://metaborin.github.io/golf-journal/) · [全18ホールの高低差](https://metaborin.github.io/golf-journal/#elevation) · [1番](https://metaborin.github.io/golf-journal/#hole-01) · [10番](https://metaborin.github.io/golf-journal/#hole-10) · [スコア記録](https://metaborin.github.io/golf-journal/#score)

<img src="art/qr.png" width="210" alt="サイトのQRコード">

## ホーム画面に追加

[アプリの追加画面](https://metaborin.github.io/golf-journal/?install=1)を開きます。今までのURLやQRコードからも「アプリを追加」を選べます。

- [iPhone・iPad](https://support.apple.com/ja-jp/guide/iphone/iphea86e5236/ios) はSafariの共有メニューから「ホーム画面に追加」を選び、「Webアプリとして開く」があればオンにして追加します。
- [Android](https://support.google.com/chrome/answer/9658361?hl=ja&co=GENIE.Platform%3DAndroid) はChromeで、パソコンはChromeまたはEdgeで開きます。「この端末にインストール」が表示されたら押してください。表示されない場合は端末ごとの案内を参照してください。
- 追加後は通信できる場所でアイコンから開き、「オフライン保存」で準備状況を確認してください。高低差一覧・断面図・攻略メモ・スコア機能は自動保存、動画18本は任意で一括保存できます。保存完了後、機内モードでも起動できることを確認しておくと安心です。
- 旧版で保存した動画は、通信できる場所で「再読み込み」後、「新版を確認」→「新版を保存」を押して更新できます。保存済みのスコアやノートは引き継ぎます。
- ブラウザとアプリで保存先が分かれる場合があります。スコアやメモがある場合は、追加前に「記録を書き出す」で控えを取り、必要に応じてアプリで「読み込む」を選びます。

## 貴志川ゴルフ倶楽部

白ティー（OUT 2,945Y、IN 3,152Y、PAR 72）を対象にした個人の攻略プランです。1Wは冬の総距離210〜220Yを想定し、打ちやすい足場と手前のミスを考慮しました。各ホールに日本語の合成音声と字幕付きのMP4があります。画面内の説明をタップすると該当場面に移動します。

- [PGM公式ガイド](https://booking.pacificgolf.co.jp/?cc_id=94&p=guide.course_layout)でヤード、パー、HDCP、地形と注意点を確認しました。
- 表紙はAIで作成したイメージイラストです。動画は独自に描いた縮尺不同の模式図です。現地のティー、ピン位置、OB境界、案内を優先してください。残り距離は概算です。谷などを越える際はキャリーを確認してください。
- 高低差とダフリ対策を含む動画は1本約40秒、合計約56.9MBです。保存した動画は「オフライン保存」の画面から削除できます。
- [既存の練習帳](https://metaborin.github.io/golf-practice-pwa/)へはトップとゴルフノートから移動できます。

## 高低差と断面図

- [全18ホールの高低差](https://metaborin.github.io/golf-journal/#elevation)では、210・215・220Yを選んでグリーン中央までの差を比較できます。番号を押すと動画を自動再生せずに断面図を開きます。パー4・5では「別の飛距離で試す」から120〜260Yを5Y刻みで指定できます。6・8・11番には刻む想定のボタンもあります。パー3は白ティーからの差を示します。
- [PGM公式ガイド](https://booking.pacificgolf.co.jp/?cc_id=94&p=guide.course_layout)と[国土地理院の空中写真](https://maps.gsi.go.jp/#16/34.23326/135.30304/&base=seamlessphoto&ls=seamlessphoto&disp=1)から経路を推定し、[国土地理院の標高タイル](https://maps.gsi.go.jp/development/hyokochi.html)を加工して作成。約1mメッシュのDEM1Aを使い、5Yごとに半径約3mの中央値を算出し、ティー候補・グリーン中央付近・210／215／220Y地点はDEM5Aでも照合しました。池などで標高が欠ける区間は線を切っています。縦方向はホール別に拡大しています。
- 残り距離は公称距離からの引き算、高低差は推定経路上の標高から算出しています。特に3・8・16番は経路と表示距離に10Yを超える差があります。現地のティーとピン、足元のライを優先してください。高低差による自動の番手指定はありません。

## ゴルフノートに投稿する

1. [ゴルフノート](https://metaborin.github.io/golf-journal/#journal)でメモを作成します。公開したいメモで「掲載用にコピー」を押します。
2. [posts.json を編集](https://github.com/metaborin/golf-journal/edit/main/posts.json)し、最初の `[` の直後に貼り付けます。コピーした文字列には項目を区切る末尾のカンマが含まれます。
3. 内容を確認して main にコミットします。GitHub Pages の更新後に再読み込みしてください。公開する情報は履歴にも残ります。

スコア、下書き、クラブの変更はブラウザのローカルストレージに置きます。サイトがサーバーに送信することはありません。端末を変える場合には「記録を書き出す」で控えを保存し、新しい端末で読み込んでください。この控えは公開リポジトリに入れないでください。

## サイトの構成

静的サイトです。GitHub Pages の公開元は main のルートです。ローカルで確認する際はこのフォルダで HTTP サーバーを起動してください。

- `course.js` に各ホールの情報と再生時刻、`media/` にMP4、`art/` に画像を収録しています。断面図・一覧は `terrain.js` で描画します。各ホールの `terrain.heights` は白ティー候補から5Yごとの標高（cm）、`null` は欠測、`green` はグリーン中央付近の標高（cm）、`trackY` は推定経路長（Y）です。
- `posts.json` は通信時に再取得します。その他の画面を変更した場合は `sw.js` の shell の版番号を更新してください。
- 動画を変更した場合は `course.js` のファイルサイズ・再生時間・各場面の開始時刻も更新してください。動画のURLにファイルサイズが付くので、更新後に「オフライン保存」を実行すると新しい版に置き換わります。サイズが変わらない更新では `app.js` の `videoFile` の版を変更します。
