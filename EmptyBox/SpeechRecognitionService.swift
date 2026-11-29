import Foundation
import Speech

/// Uses the user's explicit recording, not ambient or background audio.
final class SpeechRecognitionService {
    private var task:SFSpeechRecognitionTask?
    private var recognizer:SFSpeechRecognizer?
    private var timer:Timer?
    private var file:URL?
    private var completion:((String?,String?)->Void)?
    func transcribe(_ bytes:Data,completion:@escaping(String?,String?)->Void){
        guard self.completion == nil else{completion(nil,"正在识别另一段录音");return}
        self.completion=completion
        SFSpeechRecognizer.requestAuthorization{status in DispatchQueue.main.async{
            guard status == .authorized else{self.finish(nil,"语音识别权限未允许，请在系统设置中开启");return}
            guard let recognizer=SFSpeechRecognizer(locale:Locale(identifier:"zh-CN")),recognizer.isAvailable else{self.finish(nil,"中文识别服务当前不可用，请稍后重试");return}
            self.recognizer=recognizer
            do{
                let url=FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString+".wav")
                self.file=url;try bytes.write(to:url,options:.atomic)
                let request=SFSpeechURLRecognitionRequest(url:url);request.shouldReportPartialResults=false
                self.task=recognizer.recognitionTask(with:request){result,error in DispatchQueue.main.async{
                    if let result=result,result.isFinal{let text=result.bestTranscription.formattedString;self.finish(text.isEmpty ? nil:text,text.isEmpty ? "没有识别到内容":nil)}
                    else if let error=error{self.finish(nil,error.localizedDescription)}
                }}
                self.timer=Timer.scheduledTimer(withTimeInterval:85,repeats:false){_ in self.finish(nil,"语音识别超时，请重试")}
            }catch{self.finish(nil,error.localizedDescription)}
        }}
    }
    private func finish(_ text:String?,_ error:String?){
        guard let callback=completion else{return};completion=nil
        timer?.invalidate();timer=nil;task?.cancel();task=nil;recognizer=nil
        if let file=file{try? FileManager.default.removeItem(at:file)};file=nil;callback(text,error)
    }
    func cancel(){finish(nil,"语音识别已取消")}
}
