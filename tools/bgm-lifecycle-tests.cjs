/* Source-boundary regression: a closed native screen must release its actual music owner.
 * Actual decoded audio pause is separately exercised by BackgroundMusicTests on macOS. */
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),controller=fs.readFileSync(path.join(root,'EmptyBox/WebViewController.swift'),'utf8');
const close=controller.split('case "companion.close":')[1].split('case "minimax.tts":')[0];
assert.match(close,/stopCompanionPlayback\(\)/,'Returning home currently leaves the old BGM owner playing');
assert.doesNotMatch(controller,/controller\.add\(self, name: "emptybox"\)/,'WKWebView must not strongly retain its controller after dismissal');
assert.match(controller,/guard !companionClosed else/,'Late requests from a closed page must not restart audio');
console.log('PASS: closed-screen audio cleanup, weak bridge ownership, and stale-request guard');
