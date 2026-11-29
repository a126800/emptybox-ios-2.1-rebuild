import Foundation
import MediaPlayer
import AVFoundation

final class MediaPlaybackService: NSObject, AVAudioPlayerDelegate {
    private var targets:[(MPRemoteCommand,Any)]=[]
    var control:((String)->Void)?
    var progress:(([String:Any])->Void)?
    private var player:AVAudioPlayer?
    private var timer:Timer?
    override init(){
        super.init()
        let center=MPRemoteCommandCenter.shared()
        for(command,name)in [(center.playCommand,"play"),(center.pauseCommand,"pause"),(center.togglePlayPauseCommand,"toggle"),(center.nextTrackCommand,"next"),(center.previousTrackCommand,"previous")]{
            let target=command.addTarget{[weak self]_ in DispatchQueue.main.async{self?.control?(name)};return .success}
            targets.append((command,target))
        }
    }
    func loadMusic(_ data:Data)throws->[String:Any]{
        timer?.invalidate();player?.stop()
        let item=try AVAudioPlayer(data:data);item.delegate=self
        guard item.prepareToPlay() else{throw NSError(domain:"EmptyBox.Media",code:1,userInfo:[NSLocalizedDescriptionKey:"音频格式无法解码"])}
        player=item
        timer=Timer.scheduledTimer(withTimeInterval:0.3,repeats:true){[weak self]_ in self?.publish()}
        publish();return["duration":item.duration,"bytes":data.count]
    }
    func command(_ values:[String:Any])throws{
        guard let player=player else{throw NSError(domain:"EmptyBox.Media",code:2,userInfo:[NSLocalizedDescriptionKey:"尚未导入可播放的音频"])}
        switch values["command"] as? String ?? ""{
        case "play":try AVAudioSession.sharedInstance().setCategory(.playback,mode:.default);try AVAudioSession.sharedInstance().setActive(true);player.play()
        case "pause":player.pause()
        case "seek":player.currentTime=min(player.duration,max(0,values["time"] as? Double ?? 0))
        case "loop":player.numberOfLoops=(values["enabled"] as? Bool ?? false) ? -1 : 0
        default:break
        };publish()
    }
    private func publish(event:String="timeupdate"){
        guard let p=player else{return}
        progress?(["elapsed":p.currentTime,"duration":p.duration,"paused":!p.isPlaying,"event":event])
    }
    func audioPlayerDidFinishPlaying(_ player:AVAudioPlayer,successfully flag:Bool){publish(event:"ended")}
    func update(_ values:[String:Any])throws{
        if values["playing"] as? Bool == true {
            try AVAudioSession.sharedInstance().setCategory(.playback,mode:.default)
            try AVAudioSession.sharedInstance().setActive(true)
        }
        MPNowPlayingInfoCenter.default().nowPlayingInfo=[MPMediaItemPropertyTitle:values["title"] as? String ?? "一起听歌",MPMediaItemPropertyArtist:values["character"] as? String ?? "空盒子",MPMediaItemPropertyPlaybackDuration:values["duration"] as? Double ?? 0,MPNowPlayingInfoPropertyElapsedPlaybackTime:values["elapsed"] as? Double ?? 0,MPNowPlayingInfoPropertyPlaybackRate:(values["playing"] as? Bool ?? false) ? 1.0 : 0.0]
    }
    func clear(){timer?.invalidate();timer=nil;player?.stop();player=nil;MPNowPlayingInfoCenter.default().nowPlayingInfo=nil}
    deinit{for(command,target)in targets{command.removeTarget(target)}}
}
