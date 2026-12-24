import React, {useState} from "react";
import { Button, Text, View } from "react-native";
import * as DocumentPicker from 'expo-document-picker';
import { globalStyles } from "../styles";


export default function DemoScreen (){
    const [doc, setDoc] = useState<DocumentPicker.DocumentPickerAsset | null>(null);

    const pickDocument = async () =>{
        const res = await DocumentPicker.getDocumentAsync({});
        if(!res.canceled) setDoc (res.assets[0]);
    };
    
     return (
        <View style={[globalStyles.container, { padding: 20, gap: 12 }]}>
            <Text style={globalStyles.title}>Unggah Berkas STNK</Text>
            <Button title="Pilih Dokumen" onPress={pickDocument} />
            {doc && (
                <View style={globalStyles.clayCard}>
                    <Text>Nama: {doc.name}</Text>
                    <Text>Ukuran: {doc.size ?? 0} bytes</Text>
                    <Text>MIME: {doc.mimeType ?? '-'}</Text>
                    <Text>URI: {doc.uri}</Text>
                </View>
            )}
        </View>
    );


}
//Farrel Maulana Anshari 202410370110287