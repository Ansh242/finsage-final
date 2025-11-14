import React, { useState, useEffect } from 'react';
import {
    AgoraRTCProvider,
    useLocalCameraTrack,
    useLocalMicrophoneTrack,
    useJoin,
    useRemoteUsers,
    RemoteUser,
    LocalVideoTrack,
    ICameraVideoTrack,
    IMicrophoneAudioTrack,
} from 'agora-rtc-react';

interface AgoraVideoCallProps {
    channelName: string;
    onLeave: () => void;
}

const appId = process.env.AGORA_APP_ID || '';

// 2. Main Video Call Logic Component
const VideoCall: React.FC<AgoraVideoCallProps> = ({ channelName, onLeave }) => {
    const [micOn, setMicOn] = useState(true);
    const [cameraOn, setCameraOn] = useState(true);
    
    // State to hold the fetched token
    const [token, setToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Generate a simple UID for this user
    const [uid] = useState(() => Math.floor(Math.random() * 100000) + 1);

    // Get local camera and microphone tracks
    const { localMicrophoneTrack } = useLocalMicrophoneTrack(micOn);
    const { localCameraTrack } = useLocalCameraTrack(cameraOn);
    
    // Get remote users
    const remoteUsers = useRemoteUsers();

    // Effect to fetch the token when the component mounts
    useEffect(() => {
        const fetchToken = async () => {
            setIsLoading(true);
            setError(null);
            try {
                // Request a token from our new /api/agora-token endpoint
                const response = await fetch(`/api/agora-token?channelName=${channelName}&uid=${uid}`);
                if (!response.ok) {
                    const err = await response.json();
                    throw new Error(err.error || 'Failed to fetch token');
                }
                const data = await response.json();
                setToken(data.token);
            } catch (err: any) {
                console.error(err);
                setError(err.message);
            } finally {
                setIsLoading(false);
            }
        };

        fetchToken();
    }, [channelName, uid]);

    // useJoin hook is now conditional.
    // It will *only* run after `token` is set.
    useJoin({
        appid: appId,
        channel: channelName,
        token: token,
        uid: uid,
    }, !token); // `skip` is true if token is null

    const handleLeave = () => {
        localMicrophoneTrack?.close();
        localCameraTrack?.close();
        onLeave();
    };

    // Show loading/error states
    if (isLoading) {
        return <div className="h-full flex items-center justify-center bg-slate-800 rounded-2xl"><p>Connecting...</p></div>;
    }
    if (error) {
        return <div className="h-full flex items-center justify-center bg-slate-800 rounded-2xl"><p className="text-rose-400 p-4">Error: {error}</p></div>;
    }

    return (
        <div className="flex flex-col h-full bg-slate-900 rounded-2xl border border-slate-700 shadow-lg overflow-hidden">
            {/* Main Video Grid */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-2 p-2 relative">
                {/* Local User Video */}
                <div className="relative aspect-video bg-slate-800 rounded-lg overflow-hidden">
                    <p className="absolute top-2 left-2 z-10 bg-black/50 px-2 py-0.5 rounded text-sm">You ({uid})</p>
                    {cameraOn ? (
                        <LocalVideoTrack 
                            track={localCameraTrack} 
                            play={true} 
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                        />
                    ) : (
                         <div className="w-full h-full flex items-center justify-center text-slate-500">Camera Off</div>
                    )}
                </div>

                {/* Remote Users Video */}
                {remoteUsers.map(user => (
                    <div key={user.uid} className="relative aspect-video bg-slate-800 rounded-lg overflow-hidden">
                         <p className="absolute top-2 left-2 z-10 bg-black/50 px-2 py-0.5 rounded text-sm">User {user.uid}</p>
                        <RemoteUser 
                            user={user} 
                            playVideo={true} 
                            playAudio={true} 
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                        />
                    </div>
                ))}
            </div>

            {/* Controls */}
            <div className="bg-slate-800 p-4 flex justify-center items-center space-x-4 border-t border-slate-700">
                <button
                    onClick={() => setMicOn(m => !m)}
                    className={`p-3 rounded-full ${micOn ? 'bg-slate-600' : 'bg-rose-600'}`}
                    aria-label={micOn ? "Mute Microphone" : "Unmute Microphone"}
                >
                    <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        {micOn ? (
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                        ) : (
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3zM15 9l-6 6m0-6l6 6" />
                        )}
                    </svg>
                </button>
                <button
                    onClick={handleLeave}
                    className="p-3 rounded-full bg-rose-600"
                    aria-label="Leave Call"
                >
                    <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                         <path d="M3.5 2a.5.5 0 01.5.5v15a.5.5 0 01-1 0V2.5a.5.5 0 01.5-.5zM18.5 2a.5.5 0 01.5.5v15a.5.5 0 01-1 0V2.5a.5.5 0 01.5-.5zM13.293 4.707a1 1 0 00-1.414 0L10 6.586 8.121 4.707a1 1 0 00-1.414 1.414L8.586 8 6.707 9.879a1 1 0 101.414 1.414L10 9.414l1.879 1.879a1 1 0 001.414-1.414L11.414 8l1.879-1.879a1 1 0 000-1.414z" />
                    </svg>
                </button>
                 <button
                    onClick={() => setCameraOn(c => !c)}
                    className={`p-3 rounded-full ${cameraOn ? 'bg-slate-600' : 'bg-rose-600'}`}
                    aria-label={cameraOn ? "Turn Camera Off" : "Turn Camera On"}
                >
                    <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        {cameraOn ? (
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M4 8a2 2 0 012-2h4a2 2 0 012 2v8a2 2 0 01-2 2H6a2 2 0 01-2-2V8z" />
                        ) : (
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M4 8a2 2 0 012-2h4a2 2 0 012 2v8a2 2 0 01-2 2H6a2 2 0 01-2-2V8zM1 1l22 22" />
                        )}
                    </svg>
                </button>
            </div>
        </div>
    );
};

// 6. Main component wrapper with AgoraRTCProvider
const AgoraVideoCallWrapper: React.FC<AgoraVideoCallProps> = ({ channelName, onLeave }) => {
    if (!appId) {
        return (
            <div className="h-full flex items-center justify-center bg-slate-800 rounded-2xl border border-slate-700">
                <p className="text-rose-400 p-4 text-center">
                    Agora App ID is missing. Please add `AGORA_APP_ID` to your .env file and restart the server.
                </p>
            </div>
        );
    }

    return (
        // The provider should be configured with the appId
        <AgoraRTCProvider config={{ appid: appId }}>
            <VideoCall channelName={channelName} onLeave={onLeave} />
        </AgoraRTCProvider>
    );
};

export default AgoraVideoCallWrapper;