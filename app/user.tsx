import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text } from 'react-native';

export default function UserScreen() {
    const [users, setUsers] = useState<any[]>([]);

    useEffect(() => {
        fetch('https://jsonplaceholder.typicode.com/users')
            .then((res) => res.json())
            .then((data) => setUsers(data));
    }, []);

    return (
        <ScrollView style={{ padding: 20 }}>
            {users.map((item) => (
                <View key={item.id} style={{ marginBottom: 12 }}>
                    <Text style={{ fontWeight: 'bold' }}>{item.name}</Text>
                    <Text>{item.email}</Text>
                </View>
            ))}
        </ScrollView>
    );
}





