export function randomItemInArray<T>(arr: T[]): T {
	const randomItem = arr[Math.floor(Math.random() * arr.length)];
	return randomItem;
}
