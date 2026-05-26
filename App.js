// Importa o React e os hooks useState (para estado) e useRef (para acessar a câmera)
import React, { useState, useRef, useEffect } from "react";
// Importa os componentes nativos do React Native
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  Image,
  ActivityIndicator,
} from "react-native";

// Importa a biblioteca VisionCamera - câmera de alto desempenho
import { Camera, useCameraPermission, useCameraDevice } from "react-native-vision-camera";
// Importa a biblioteca Expo para salvar mídias na galeria
import * as MediaLibrary from "expo-media-library";

// Componente principal do aplicativo
export default function App() {
  // Referência à câmera para acessar seus métodos
  const cameraRef = useRef(null);
  
  // Estados do aplicativo
  const [image, setImage] = useState(null); // Armazena a URI da imagem/vídeo capturado
  const [mediaType, setMediaType] = useState("image"); // Tipo de mídia: 'image' ou 'video'
  const [cameraFacing, setCameraFacing] = useState("back"); // Câmera: 'back' ou 'front'
  const [flashMode, setFlashMode] = useState("off"); // Flash: 'off', 'on', 'auto'
  const [isRecording, setIsRecording] = useState(false); // Controla se está gravando
  const [isLoading, setIsLoading] = useState(false); // Indicador de carregamento
  
  // Hook para gerenciar as permissões de câmera
  const { hasPermission, requestPermission } = useCameraPermission();
  
  // Hook para obter o dispositivo de câmera (traseira ou frontal)
  const device = useCameraDevice(cameraFacing);

  // Solicita permissões quando o app é aberto
  useEffect(() => {
    if (!hasPermission) {
      requestPermission();
    }
    // Solicita permissão de galeria
    (async () => {
      await MediaLibrary.requestPermissionsAsync();
    })();
  }, [hasPermission, requestPermission]);

  // FUNÇÃO 1: Capturar Foto
  const handleTakePhoto = async () => {
    try {
      setIsLoading(true);
      if (cameraRef.current) {
        // Captura a foto usando a câmera
        const photo = await cameraRef.current.takePhoto({
          qualityPrioritization: "quality",
        });
        
        // Salva a URI da foto
        const photoUri = `file://${photo.path}`;
        setImage(photoUri);
        setMediaType("image");
        
        // Salva na galeria
        try {
          await MediaLibrary.createAssetAsync(photoUri);
          Alert.alert("Sucesso", "Foto capturada e salva na galeria!");
        } catch (error) {
          Alert.alert("Aviso", "Foto capturada, mas houve erro ao salvar na galeria.");
        }
      }
    } catch (error) {
      Alert.alert("Erro", "Erro ao capturar foto: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // FUNÇÃO 2: Gravar Vídeo
  const handleStartVideoRecording = async () => {
    try {
      if (cameraRef.current && !isRecording) {
        setIsRecording(true);
        await cameraRef.current.startRecording({
          onRecordingFinished: async (video) => {
            // Quando termina a gravação, salva na galeria
            try {
              const videoUri = video.path;
              await MediaLibrary.createAssetAsync(`file://${videoUri}`);
              setImage(`file://${videoUri}`);
              setMediaType("video");
              Alert.alert("Sucesso", "Vídeo gravado e salvo na galeria!");
            } catch (error) {
              Alert.alert("Erro", "Erro ao salvar vídeo: " + error.message);
            }
          },
          onRecordingError: (error) => {
            Alert.alert("Erro", "Erro ao gravar vídeo: " + error.message);
          },
        });
      }
    } catch (error) {
      Alert.alert("Erro", "Erro ao iniciar gravação: " + error.message);
    }
  };

  // FUNÇÃO 3: Parar Gravação de Vídeo
  const handleStopVideoRecording = async () => {
    try {
      if (cameraRef.current && isRecording) {
        await cameraRef.current.stopRecording();
        setIsRecording(false);
      }
    } catch (error) {
      Alert.alert("Erro", "Erro ao parar gravação: " + error.message);
    }
  };

  // FUNÇÃO 4: Alternar Câmera (Frontal/Traseira)
  const handleToggleCameraFacing = () => {
    setCameraFacing(current => (current === "back" ? "front" : "back"));
  };

  // FUNÇÃO 5: Alternar Flash
  const handleToggleFlash = () => {
    setFlashMode(current => {
      if (current === "off") return "on";
      if (current === "on") return "auto";
      return "off";
    });
  };

  // FUNÇÃO 6: Fechar visualização de mídia
  const handleCloseMedia = () => {
    setImage(null);
    setMediaType("image");
  };

  // Se não tem permissão, mostra mensagem
  if (!hasPermission) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>
          Permissão de câmera é necessária para usar este app
        </Text>
        <Pressable
          style={styles.button}
          onPress={requestPermission}
        >
          <Text style={styles.buttonText}>Conceder Permissão</Text>
        </Pressable>
      </View>
    );
  }

  // Se não conseguiu obter o dispositivo de câmera
  if (!device) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>
          Câmera não disponível
        </Text>
      </View>
    );
  }

  // Renderização principal
  return (
    <View style={styles.container}>
      {/* Se há mídia capturada, mostra a visualização */}
      {image ? (
        <View style={styles.mediaContainer}>
          {mediaType === "image" ? (
            <Image
              source={{ uri: image }}
              style={styles.capturedMedia}
            />
          ) : (
            <View style={styles.videoPlaceholder}>
              <Text style={styles.videoText}>Vídeo Gravado</Text>
              <Text style={styles.videoPath}>{image.split("/").pop()}</Text>
            </View>
          )}
          <Pressable
            style={[styles.button, styles.closeButton]}
            onPress={handleCloseMedia}
          >
            <Text style={styles.buttonText}>Fechar</Text>
          </Pressable>
        </View>
      ) : (
        /* Se não há mídia, mostra a câmera */
        <View style={styles.cameraContainer}>
          <Camera
            ref={cameraRef}
            style={styles.camera}
            device={device}
            isActive={true}
            photo={true}
            video={true}
            audio={true}
            flash={flashMode}
          />
          
          {/* Controles da câmera */}
          <View style={styles.controlsContainer}>
            {/* Informações do status */}
            <View style={styles.statusBar}>
              <Text style={styles.statusText}>
                Câmera: {cameraFacing === "back" ? "Traseira" : "Frontal"}
              </Text>
              <Text style={styles.statusText}>
                Flash: {flashMode.toUpperCase()}
              </Text>
            </View>
            
            {/* Botões de controle */}
            <View style={styles.buttonRow}>
              {/* Botão de Trocar Câmera */}
              <Pressable
                style={[styles.button, styles.smallButton]}
                onPress={handleToggleCameraFacing}
              >
                <Text style={styles.buttonText}>↔️</Text>
              </Pressable>
              
              {/* Botão de Tirar Foto ou Parar Vídeo */}
              {isRecording ? (
                <Pressable
                  style={[styles.button, styles.stopButton]}
                  onPress={handleStopVideoRecording}
                >
                  <Text style={styles.buttonText}>⏹ Parar</Text>
                </Pressable>
              ) : (
                <>
                  <Pressable
                    style={[styles.button, styles.photoButton]}
                    onPress={handleTakePhoto}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.buttonText}>📷 Foto</Text>
                    )}
                  </Pressable>
                  
                  {/* Botão de Gravar Vídeo */}
                  <Pressable
                    style={[styles.button, styles.videoButton]}
                    onPress={handleStartVideoRecording}
                  >
                    <Text style={styles.buttonText}>🎥 Vídeo</Text>
                  </Pressable>
                </>
              )}
              
              {/* Botão de Toggle Flash */}
              <Pressable
                style={[styles.button, styles.smallButton]}
                onPress={handleToggleFlash}
              >
                <Text style={styles.buttonText}>💡</Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

// Estilos do aplicativo
const styles = StyleSheet.create({
  // Container principal
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  
  // Câmera
  cameraContainer: {
    flex: 1,
    position: "relative",
  },
  camera: {
    flex: 1,
  },
  
  // Controles
  controlsContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    padding: 16,
  },
  statusBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 16,
  },
  statusText: {
    color: "#fff",
    fontSize: 12,
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    gap: 10,
  },
  
  // Botões
  button: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: "#007AFF",
    justifyContent: "center",
    alignItems: "center",
  },
  smallButton: {
    paddingHorizontal: 12,
  },
  photoButton: {
    backgroundColor: "#FF9500",
  },
  videoButton: {
    backgroundColor: "#FF2D55",
  },
  stopButton: {
    backgroundColor: "#00C7BE",
  },
  closeButton: {
    marginTop: 16,
  },
  buttonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  
  // Mídia capturada
  mediaContainer: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  capturedMedia: {
    width: "100%",
    height: "80%",
    borderRadius: 12,
    resizeMode: "contain",
  },
  videoPlaceholder: {
    width: "100%",
    height: "80%",
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  videoText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  videoPath: {
    color: "#999",
    fontSize: 12,
    marginTop: 8,
  },
  
  // Permissão
  permissionContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000",
    padding: 16,
  },
  permissionText: {
    color: "#fff",
    fontSize: 16,
    marginBottom: 16,
    textAlign: "center",
  },
  
  // Estilo do título (mantido de antes)
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 20,
  },
  // Estilo original da imagem capturada
  image: {
    width: 300,
    height: 300,
    marginTop: 20,
  },
});
