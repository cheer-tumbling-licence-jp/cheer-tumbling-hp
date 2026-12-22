#!/usr/bin/env bash
# ============================================================
# 協会公式HP 公開スクリプト
# 使い方： ./publish.sh "更新メモ"
# 例：    ./publish.sh "お知らせを更新"
#
# 何が起こるか：
#   1. 変更されたファイルをすべてGitに記録
#   2. GitHubに送信
#   3. 数分後、 https://cheer-tumbling.jp/ に自動反映
# ============================================================

set -e
cd "$(dirname "$0")"

MSG="${1:-Update on $(date +%Y-%m-%d\ %H:%M)}"

echo "▶ 変更を確認しています..."
if [ -z "$(git status --porcelain)" ]; then
  echo "✓ 変更はありません。終了します。"; exit 0
fi
git status --short

# ▼ 公開前の文字落ち検査（2026-12-22〜・中村さん「文字落ちはエラー」）
#   1〜2文字だけの行・横はみ出し・画面のエラーが1件でもあれば公開しない。
#   どうしても今すぐ公開が要るときだけ SKIP_MOJIOCHI=1 ./publish.sh "メモ"（理由を必ず記録に書く）
if [ "${SKIP_MOJIOCHI:-0}" != "1" ]; then
  echo "▶ 文字落ちを検査しています（320〜1440px・1pxおき）..."
  if ! node ../tools/文字落ち検査.mjs index.html cheernic.html reports.html seminar-2026-07-26.html seminar-2026-08-19.html seminar-2026-4th-kanto.html; then
    echo ""
    echo "✗ 文字落ち・はみ出しが残っています。直してから公開してください（何も送っていません）。"
    exit 1
  fi
fi

echo ""
echo "▶ コミット作成: $MSG"
git add -A
git commit -m "$MSG"

echo ""
echo "▶ GitHubに送信..."
git push origin main

echo ""
echo "✅ 送信完了！1〜2分後に下記URLへ自動反映されます："
echo "   https://cheer-tumbling.jp/"
echo ""
echo "（反映状況の確認）"
echo "   https://github.com/cheer-tumbling-licence-jp/cheer-tumbling-hp/actions"
